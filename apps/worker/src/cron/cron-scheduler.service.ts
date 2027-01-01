import {
  Inject,
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  EXECUTIONS_QUEUE_NAME,
  queuePrefix,
  redisConnectionFromUrl,
  type ExecutionJobData,
  type WorkflowDefinition,
} from '@flowforge/shared';
import { ENV, type WorkerEnv } from '../config/env.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { matchesCron } from './cron-matcher.js';

const CRON_TICK_MS = 15_000;

@Injectable()
export class CronScheduler implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(CronScheduler.name);
  private queue?: Queue<ExecutionJobData>;
  private timer?: NodeJS.Timeout;
  private ticking = false;

  constructor(
    @Inject(ENV) private readonly env: WorkerEnv,
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  onModuleInit() {
    this.queue = new Queue<ExecutionJobData>(EXECUTIONS_QUEUE_NAME, {
      connection: redisConnectionFromUrl(this.env.REDIS_URL),
      prefix: queuePrefix(this.env.NODE_ENV),
      defaultJobOptions: {
        removeOnComplete: { age: 60 * 60, count: 1000 },
        removeOnFail: { age: 7 * 24 * 60 * 60 },
      },
    });
    this.queue.on('error', (error) =>
      this.logger.error(`Cron queue error: ${error.message}`),
    );

    this.timer = setInterval(() => {
      this.tick().catch((error: Error) =>
        this.logger.error(`Cron tick failed: ${error.message}`),
      );
    }, CRON_TICK_MS);
    this.timer.unref();
  }

  async tick(now = new Date()): Promise<number> {
    const queue = this.queue;
    if (!queue || this.ticking) return 0;
    this.ticking = true;

    let scheduledCount = 0;
    try {
      const workflows = await this.prisma.workflow.findMany({
        where: { isActive: true },
        select: {
          id: true,
          workspaceId: true,
          version: true,
          definition: true,
        },
      });

      for (const wf of workflows) {
        const def = wf.definition as unknown as WorkflowDefinition;
        const cronNode = def.nodes?.find((n) => n.type === 'trigger.cron');
        if (!cronNode) continue;

        const config = (cronNode.config ?? {}) as {
          cron?: string;
          timezone?: string;
        };
        if (!config.cron) continue;

        const timezone = config.timezone ?? 'UTC';
        const { matched, minuteKey } = matchesCron(config.cron, now, timezone);
        if (!matched) continue;

        // Unique (workflowId, idempotencyKey) ensures at most one execution per minute
        // across all worker replicas.
        const idempotencyKey = `cron:${minuteKey}`;
        let execution: { id: string } | null = null;
        try {
          execution = await this.prisma.execution.create({
            data: {
              workspaceId: wf.workspaceId,
              workflowId: wf.id,
              workflowVersion: wf.version,
              definition: wf.definition as Prisma.InputJsonValue,
              trigger: 'CRON',
              input: {
                scheduledAt: now.toISOString(),
                cron: config.cron,
                timezone,
              },
              idempotencyKey,
            },
            select: { id: true },
          });
        } catch (error) {
          if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002'
          ) {
            continue;
          }
          throw error;
        }

        await queue.add(
          'run',
          { executionId: execution.id, workspaceId: wf.workspaceId },
          { jobId: execution.id },
        );
        scheduledCount += 1;
        this.logger.log(
          `Scheduled CRON execution ${execution.id} for workflow ${wf.id} (${minuteKey})`,
        );
      }

      return scheduledCount;
    } finally {
      this.ticking = false;
    }
  }

  async onApplicationShutdown() {
    if (this.timer) clearInterval(this.timer);
    await this.queue?.close();
  }
}
