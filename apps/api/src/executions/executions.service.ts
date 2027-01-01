import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Queue } from 'bullmq';
import type {
  CreateExecutionInput,
  ExecutionJobData,
  ListExecutionsQuery,
  WorkflowDefinition,
} from '@flowforge/shared';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { EXECUTIONS_QUEUE } from '../queue/queue.constants';

const EXECUTION_SELECT = {
  id: true,
  workflowId: true,
  workflowVersion: true,
  status: true,
  trigger: true,
  queuedAt: true,
  startedAt: true,
  finishedAt: true,
} as const;

// Without a timeout, a Redis outage would hang the request until Redis returns.
const ENQUEUE_TIMEOUT_MS = 3000;

const asJson = (value: unknown) => value as Prisma.InputJsonValue;

// The database row is the source of truth. An execution is created as QUEUED
// first, then a job is published. If publishing fails (Redis down, process
// crash), the row stays QUEUED and republishStaleQueued() publishes it later.
// Publishing uses the execution id as the job id, so doing it twice is harmless.
@Injectable()
export class ExecutionsService {
  private readonly logger = new Logger(ExecutionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(EXECUTIONS_QUEUE) private readonly queue: Queue<ExecutionJobData>,
  ) {}

  async list(workspaceId: string, { workflowId, limit, cursor }: ListExecutionsQuery) {
    const rows = await this.prisma.execution.findMany({
      where: {
        workspaceId,
        ...(workflowId && { workflowId }),
      },
      orderBy: [{ queuedAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      select: {
        ...EXECUTION_SELECT,
        error: true,
        workflow: { select: { name: true } },
      },
    });

    const hasMore = rows.length > limit;
    const items = (hasMore ? rows.slice(0, limit) : rows).map(
      ({ workflow, ...rest }) => ({
        ...rest,
        workflowName: workflow.name,
      }),
    );

    return {
      items,
      nextCursor: hasMore ? items[items.length - 1].id : null,
    };
  }

  async create(
    workspaceId: string,
    workflowId: string,
    input: CreateExecutionInput,
    idempotencyKey?: string,
    trigger: 'MANUAL' | 'WEBHOOK' | 'CRON' = 'MANUAL',
  ) {
    const workflow = await this.prisma.workflow.findFirst({
      where: { id: workflowId, workspaceId },
      select: { version: true, definition: true },
    });
    if (!workflow) {
      throw new NotFoundException({
        code: 'WORKFLOW_NOT_FOUND',
        message: 'Không tìm thấy workflow',
      });
    }

    return this.createForWorkflow(
      { workspaceId, workflowId, ...workflow },
      input.input,
      idempotencyKey,
      trigger,
    );
  }

  async triggerWebhook(
    workflowId: string,
    method: string,
    payload: Record<string, unknown>,
    secretHeader?: string,
    idempotencyKey?: string,
  ) {
    const workflow = await this.prisma.workflow.findUnique({
      where: { id: workflowId },
      select: {
        id: true,
        workspaceId: true,
        version: true,
        definition: true,
        isActive: true,
      },
    });
    if (!workflow) {
      throw new NotFoundException({
        code: 'WORKFLOW_NOT_FOUND',
        message: 'Không tìm thấy workflow',
      });
    }
    if (!workflow.isActive) {
      throw new BadRequestException({
        code: 'WORKFLOW_INACTIVE',
        message: 'Workflow chưa được kích hoạt',
      });
    }

    const def = workflow.definition as unknown as WorkflowDefinition;
    const triggerNode = def.nodes?.find((n) => n.type === 'trigger.webhook');
    if (!triggerNode) {
      throw new BadRequestException({
        code: 'WEBHOOK_NOT_CONFIGURED',
        message: 'Workflow này không sử dụng Webhook Trigger',
      });
    }

    const config = (triggerNode.config ?? {}) as {
      method?: string;
      secret?: string;
    };
    const expectedMethod = config.method ?? 'POST';
    if (expectedMethod !== 'ANY' && method.toUpperCase() !== expectedMethod) {
      throw new BadRequestException({
        code: 'WEBHOOK_METHOD_NOT_ALLOWED',
        message: `Webhook chỉ chấp nhận phương thức ${expectedMethod}`,
      });
    }

    if (config.secret && config.secret.trim() !== '') {
      if (secretHeader !== config.secret) {
        throw new UnauthorizedException({
          code: 'WEBHOOK_SECRET_INVALID',
          message: 'Webhook secret không hợp lệ',
        });
      }
    }

    return this.createForWorkflow(
      {
        workspaceId: workflow.workspaceId,
        workflowId: workflow.id,
        version: workflow.version,
        definition: workflow.definition,
      },
      payload,
      idempotencyKey,
      'WEBHOOK',
    );
  }

  private async createForWorkflow(
    workflow: {
      workspaceId: string;
      workflowId: string;
      version: number;
      definition: Prisma.JsonValue;
    },
    inputData: Record<string, unknown> | undefined,
    idempotencyKey?: string,
    trigger: 'MANUAL' | 'WEBHOOK' | 'CRON' = 'MANUAL',
  ) {
    let execution;
    try {
      execution = await this.prisma.execution.create({
        data: {
          workspaceId: workflow.workspaceId,
          workflowId: workflow.workflowId,
          workflowVersion: workflow.version,
          // Snapshot: later edits to the workflow must not change this run.
          definition: asJson(workflow.definition),
          trigger,
          input: inputData === undefined ? undefined : asJson(inputData),
          idempotencyKey,
        },
        select: EXECUTION_SELECT,
      });
    } catch (error) {
      // The unique (workflowId, idempotencyKey) constraint decides who wins when
      // the same key arrives twice, even concurrently. The loser returns the winner.
      if (
        idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        execution = await this.prisma.execution.findFirst({
          where: { workflowId: workflow.workflowId, idempotencyKey },
          select: EXECUTION_SELECT,
        });
      }
      if (!execution) throw error;
    }

    // Also runs for a replayed key: it heals a publish that was lost the first time.
    if (execution.status === 'QUEUED') {
      await this.enqueue({
        id: execution.id,
        workspaceId: workflow.workspaceId,
      });
    }
    return execution;
  }

  async get(workspaceId: string, executionId: string) {
    const execution = await this.prisma.execution.findFirst({
      where: { id: executionId, workspaceId },
      select: {
        ...EXECUTION_SELECT,
        input: true,
        error: true,
        workflow: { select: { name: true } },
        steps: {
          orderBy: { nodeId: 'asc' },
          select: {
            nodeId: true,
            nodeType: true,
            status: true,
            attempt: true,
            input: true,
            output: true,
            error: true,
            startedAt: true,
            finishedAt: true,
          },
        },
      },
    });
    if (!execution) {
      throw new NotFoundException({
        code: 'EXECUTION_NOT_FOUND',
        message: 'Không tìm thấy lần chạy',
      });
    }
    const { workflow, ...rest } = execution;
    return { ...rest, workflowName: workflow.name };
  }

  async cancel(workspaceId: string, executionId: string) {
    await this.prisma.execution.updateMany({
      where: {
        id: executionId,
        workspaceId,
        status: { in: ['QUEUED', 'RUNNING'] },
      },
      data: {
        status: 'CANCELLED',
        error: 'Lần chạy đã bị hủy bởi người dùng',
        finishedAt: new Date(),
      },
    });
    return this.get(workspaceId, executionId);
  }

  async resume(workspaceId: string, executionId: string) {
    const execution = await this.prisma.execution.findFirst({
      where: { id: executionId, workspaceId },
      select: { id: true, status: true },
    });
    if (!execution) {
      throw new NotFoundException({
        code: 'EXECUTION_NOT_FOUND',
        message: 'Không tìm thấy lần chạy',
      });
    }
    if (execution.status !== 'FAILED') {
      throw new BadRequestException({
        code: 'EXECUTION_NOT_RESUMABLE',
        message: 'Chỉ có thể chạy lại từ bước lỗi khi lần chạy ở trạng thái FAILED',
      });
    }

    await this.prisma.$transaction([
      this.prisma.executionStep.updateMany({
        where: {
          executionId,
          status: { in: ['FAILED', 'SKIPPED', 'RUNNING'] },
        },
        data: {
          status: 'PENDING',
          error: null,
          startedAt: null,
          finishedAt: null,
        },
      }),
      this.prisma.execution.update({
        where: { id: executionId },
        data: {
          status: 'QUEUED',
          error: null,
          finishedAt: null,
        },
      }),
    ]);

    await this.enqueue({ id: executionId, workspaceId });
    return this.get(workspaceId, executionId);
  }

  /**
   * Publishes executions that are still QUEUED after `olderThanMs`, meaning their
   * job was lost. Meant to run periodically from the worker. Returns how many
   * were published.
   */
  async republishStaleQueued(olderThanMs = 30_000, limit = 100) {
    const stale = await this.prisma.execution.findMany({
      where: {
        status: 'QUEUED',
        queuedAt: { lt: new Date(Date.now() - olderThanMs) },
      },
      orderBy: { queuedAt: 'asc' },
      take: limit,
      select: { id: true, workspaceId: true },
    });

    let published = 0;
    for (const execution of stale) {
      if (await this.enqueue(execution)) published += 1;
    }
    return published;
  }

  private async enqueue(execution: { id: string; workspaceId: string }) {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.queue.add(
          'run',
          { executionId: execution.id, workspaceId: execution.workspaceId },
          { jobId: execution.id },
        ),
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(
            () => reject(new Error('enqueue timed out')),
            ENQUEUE_TIMEOUT_MS,
          );
        }),
      ]);
      return true;
    } catch (error) {
      // Not fatal: the row stays QUEUED and will be republished.
      this.logger.error(
        `Could not enqueue execution ${execution.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    } finally {
      clearTimeout(timer);
    }
  }
}
