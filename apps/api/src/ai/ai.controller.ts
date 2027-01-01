import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  explainExecutionSchema,
  generateWorkflowSchema,
  type ExplainExecutionInput,
  type GenerateWorkflowInput,
} from '@flowforge/shared';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { WorkspaceAccessGuard } from '../workspaces/workspace-access.guard';
import {
  CurrentMembership,
  RequireRole,
} from '../workspaces/workspace.decorators';
import type { WorkspaceMembership } from '../workspaces/workspace-roles';
import { AiService } from './ai.service';

@Controller('workspaces/:workspaceId/ai')
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('generate-workflow')
  @RequireRole('EDITOR')
  generateWorkflow(
    @Body(new ZodValidationPipe(generateWorkflowSchema))
    body: GenerateWorkflowInput,
  ) {
    return this.ai.generateWorkflow(body.prompt);
  }

  @Post('explain-execution')
  explainExecution(
    @CurrentMembership() membership: WorkspaceMembership,
    @Body(new ZodValidationPipe(explainExecutionSchema))
    body: ExplainExecutionInput,
  ) {
    return this.ai.explainExecution(membership.workspaceId, body.executionId);
  }
}
