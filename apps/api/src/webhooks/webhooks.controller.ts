import {
  All,
  Body,
  Controller,
  Headers,
  HttpCode,
  Param,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { idempotencyKeySchema } from '@flowforge/shared';
import { IdempotencyKey } from '../common/decorators/idempotency-key.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ExecutionsService } from '../executions/executions.service';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly executions: ExecutionsService) {}

  @All(':workflowId')
  @HttpCode(202)
  async handle(
    @Param('workflowId') workflowId: string,
    @Req() req: Request,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
    @Headers('x-webhook-secret') secret: string | undefined,
    @IdempotencyKey(new ZodValidationPipe(idempotencyKeySchema))
    idempotencyKey: string | undefined,
  ) {
    const safeHeaders: Record<string, string> = {};
    for (const key of ['content-type', 'user-agent', 'x-request-id']) {
      const val = req.headers[key];
      if (typeof val === 'string') safeHeaders[key] = val;
    }

    return this.executions.triggerWebhook(
      workflowId,
      req.method,
      {
        method: req.method,
        body: body ?? null,
        query,
        headers: safeHeaders,
        receivedAt: new Date().toISOString(),
      },
      secret,
      idempotencyKey,
    );
  }
}
