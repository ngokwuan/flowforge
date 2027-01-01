import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  createCredentialSchema,
  type CreateCredentialInput,
} from '@flowforge/shared';
import {
  CurrentUser,
  type AuthUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { WorkspaceAccessGuard } from '../workspaces/workspace-access.guard';
import {
  CurrentMembership,
  RequireRole,
} from '../workspaces/workspace.decorators';
import type { WorkspaceMembership } from '../workspaces/workspace-roles';
import { CredentialsService } from './credentials.service';

@Controller('workspaces/:workspaceId/credentials')
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class CredentialsController {
  constructor(private readonly credentials: CredentialsService) {}

  @Get()
  list(@CurrentMembership() membership: WorkspaceMembership) {
    return this.credentials.list(membership.workspaceId);
  }

  @Post()
  @RequireRole('EDITOR')
  create(
    @CurrentUser() user: AuthUser,
    @CurrentMembership() membership: WorkspaceMembership,
    @Body(new ZodValidationPipe(createCredentialSchema))
    body: CreateCredentialInput,
  ) {
    return this.credentials.create(membership.workspaceId, user.id, body);
  }

  @Delete(':credentialId')
  @RequireRole('EDITOR')
  @HttpCode(204)
  remove(
    @CurrentMembership() membership: WorkspaceMembership,
    @Param('credentialId') credentialId: string,
  ) {
    return this.credentials.remove(membership.workspaceId, credentialId);
  }
}
