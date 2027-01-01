import {
  Body,
  Controller,
  Get,
  HttpCode,
  type MessageEvent,
  Param,
  Post,
  Query,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { Observable } from 'rxjs';
import {
  createExecutionSchema,
  idempotencyKeySchema,
  listExecutionsQuerySchema,
  type CreateExecutionInput,
  type ListExecutionsQuery,
} from '@flowforge/shared';
import type { Env } from '../common/pipes/env-validation.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { IdempotencyKey } from '../common/decorators/idempotency-key.decorator';
import { WorkspaceAccessGuard } from '../workspaces/workspace-access.guard';
import {
  CurrentMembership,
  RequireRole,
} from '../workspaces/workspace.decorators';
import type { WorkspaceMembership } from '../workspaces/workspace-roles';
import { ExecutionsService } from './executions.service';

@Controller('workspaces/:workspaceId')
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class ExecutionsController {
  constructor(
    private readonly executions: ExecutionsService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Get('executions')
  list(
    @CurrentMembership() membership: WorkspaceMembership,
    @Query(new ZodValidationPipe(listExecutionsQuerySchema))
    query: ListExecutionsQuery,
  ) {
    return this.executions.list(membership.workspaceId, query);
  }

  // 202 Accepted: the run is recorded and queued, not finished.
  @Post('workflows/:workflowId/executions')
  @RequireRole('EDITOR')
  @HttpCode(202)
  create(
    @CurrentMembership() membership: WorkspaceMembership,
    @Param('workflowId') workflowId: string,
    @Body(new ZodValidationPipe(createExecutionSchema))
    body: CreateExecutionInput,
    @IdempotencyKey(new ZodValidationPipe(idempotencyKeySchema))
    idempotencyKey: string | undefined,
  ) {
    return this.executions.create(
      membership.workspaceId,
      workflowId,
      body,
      idempotencyKey,
    );
  }

  @Get('executions/:executionId')
  get(
    @CurrentMembership() membership: WorkspaceMembership,
    @Param('executionId') executionId: string,
  ) {
    return this.executions.get(membership.workspaceId, executionId);
  }

  @Sse('executions/:executionId/stream')
  stream(
    @CurrentMembership() membership: WorkspaceMembership,
    @Param('executionId') executionId: string,
  ): Observable<MessageEvent> {
    const workspaceId = membership.workspaceId;
    const redisUrl = this.config.get('REDIS_URL', { infer: true });

    return new Observable<MessageEvent>((subscriber) => {
      let closed = false;
      let sub: Redis | null = null;

      const pushSnapshot = async () => {
        if (closed) return;
        const snapshot = await this.executions.get(workspaceId, executionId);
        if (closed) return;
        subscriber.next({ data: snapshot });
        if (
          snapshot.status === 'SUCCESS' ||
          snapshot.status === 'FAILED' ||
          snapshot.status === 'CANCELLED'
        ) {
          closed = true;
          subscriber.complete();
        }
      };

      const start = async () => {
        await pushSnapshot();
        if (closed) return;

        sub = new Redis(redisUrl, { maxRetriesPerRequest: null });
        sub.on('error', () => {
          // Stream stays open with client fallback if Redis pub/sub hiccups
        });
        await sub.subscribe(`execution:${executionId}`);
        sub.on('message', () => {
          void pushSnapshot().catch(() => undefined);
        });
      };

      void start().catch((err) => {
        if (!closed) subscriber.error(err);
      });

      return () => {
        closed = true;
        if (sub) {
          void sub.unsubscribe().catch(() => undefined);
          void sub.quit().catch(() => undefined);
        }
      };
    });
  }

  @Post('executions/:executionId/cancel')
  @RequireRole('EDITOR')
  @HttpCode(200)
  cancel(
    @CurrentMembership() membership: WorkspaceMembership,
    @Param('executionId') executionId: string,
  ) {
    return this.executions.cancel(membership.workspaceId, executionId);
  }

  @Post('executions/:executionId/resume')
  @RequireRole('EDITOR')
  @HttpCode(200)
  resume(
    @CurrentMembership() membership: WorkspaceMembership,
    @Param('executionId') executionId: string,
  ) {
    return this.executions.resume(membership.workspaceId, executionId);
  }
}
