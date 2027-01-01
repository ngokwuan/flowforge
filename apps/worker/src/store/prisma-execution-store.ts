import { Inject, Injectable, OnApplicationShutdown } from '@nestjs/common';
import { Redis } from 'ioredis';
import type {
  ClaimedExecution,
  ExecutionStore,
  FinalStatus,
  PriorStepState,
  StepFinish,
} from '@flowforge/engine';
import type { WorkflowDefinition } from '@flowforge/shared';
import { ENV, type WorkerEnv } from '../config/env.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

// A JSON column distinguishes "no value" (SQL NULL) from the JSON value null.
const toJson = (value: unknown) =>
  value === null ? Prisma.JsonNull : (value as Prisma.InputJsonValue);

@Injectable()
export class PrismaExecutionStore
  implements ExecutionStore, OnApplicationShutdown
{
  private pub?: Redis;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: WorkerEnv,
  ) {
    this.pub = new Redis(this.env.REDIS_URL, { lazyConnect: true });
    this.pub.on('error', () => undefined);
  }

  private emitProgress(executionId: string, event: string) {
    void this.pub
      ?.publish(`execution:${executionId}`, JSON.stringify({ event, at: Date.now() }))
      .catch(() => undefined);
  }

  // One UPDATE ... WHERE status = 'QUEUED'. The database decides who wins when
  // several workers try at once: exactly one gets count = 1.
  async claim(executionId: string): Promise<ClaimedExecution | null> {
    const { count } = await this.prisma.execution.updateMany({
      where: { id: executionId, status: 'QUEUED' },
      data: { status: 'RUNNING', startedAt: new Date() },
    });
    if (count === 0) return null;

    const row = await this.prisma.execution.findUnique({
      where: { id: executionId },
      select: {
        id: true,
        workspaceId: true,
        definition: true,
        input: true,
        steps: {
          select: { nodeId: true, status: true, output: true },
        },
      },
    });
    if (!row) return null;

    this.emitProgress(executionId, 'claimed');

    const priorSteps: PriorStepState[] = row.steps.map((s) => ({
      nodeId: s.nodeId,
      status: s.status as PriorStepState['status'],
      output: s.output ?? undefined,
    }));

    return {
      id: row.id,
      workspaceId: row.workspaceId,
      // Validated when the workflow was saved, then snapshotted into the execution.
      definition: row.definition as unknown as WorkflowDefinition,
      input: (row.input ?? null) as Record<string, unknown> | null,
      ...(priorSteps.length > 0 ? { priorSteps } : {}),
    };
  }

  async initSteps(
    executionId: string,
    nodes: Array<{ id: string; type: string }>,
  ) {
    await this.prisma.executionStep.createMany({
      data: nodes.map((node) => ({
        executionId,
        nodeId: node.id,
        nodeType: node.type,
      })),
      skipDuplicates: true, // makes starting a step list safe to repeat
    });
  }

  async startStep(executionId: string, nodeId: string, input: unknown) {
    await this.prisma.executionStep.updateMany({
      where: { executionId, nodeId },
      data: {
        status: 'RUNNING',
        startedAt: new Date(),
        input: input === undefined ? undefined : toJson(input),
      },
    });
    this.emitProgress(executionId, `step:start:${nodeId}`);
  }

  async finishStep(executionId: string, nodeId: string, result: StepFinish) {
    await this.prisma.executionStep.updateMany({
      where: { executionId, nodeId },
      data: {
        status: result.status,
        attempt: result.attempt,
        error: result.error ?? null,
        output: result.output === undefined ? undefined : toJson(result.output),
        finishedAt: new Date(),
      },
    });
    this.emitProgress(executionId, `step:finish:${nodeId}`);
  }

  // Only a RUNNING execution can finish, so a late call cannot overwrite a final state.
  async finish(executionId: string, status: FinalStatus, error?: string) {
    await this.prisma.execution.updateMany({
      where: { id: executionId, status: 'RUNNING' },
      data: { status, error: error ?? null, finishedAt: new Date() },
    });
    this.emitProgress(executionId, `finish:${status}`);
  }

  async onApplicationShutdown() {
    await this.pub?.quit().catch(() => undefined);
  }
}
