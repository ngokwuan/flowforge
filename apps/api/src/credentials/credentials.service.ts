import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CreateCredentialInput } from '@flowforge/shared';
import type { Env } from '../common/pipes/env-validation.pipe';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const CREDENTIAL_SUMMARY_SELECT = {
  id: true,
  name: true,
  type: true,
  createdAt: true,
  updatedAt: true,
} as const;

export function deriveAesKey(rawKey: string): Buffer {
  // Accept base64-encoded 32-byte key or derive a deterministic 32-byte key via SHA-256.
  const decoded = Buffer.from(rawKey, 'base64');
  if (decoded.length === 32 && decoded.toString('base64') === rawKey) {
    return decoded;
  }
  return createHash('sha256').update(rawKey, 'utf8').digest();
}

export function encryptSecret(
  plaintext: string,
  key: Buffer,
): { encryptedVal: string; iv: string; authTag: string } {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return {
    encryptedVal: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  };
}

export function decryptSecret(
  payload: { encryptedVal: string; iv: string; authTag: string },
  key: Buffer,
): string {
  const decipher = createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(payload.iv, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(payload.encryptedVal, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}

@Injectable()
export class CredentialsService {
  private readonly key: Buffer;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService<Env, true>,
  ) {
    const raw =
      config.get('CREDENTIAL_ENCRYPTION_KEY', { infer: true })?.trim() ||
      config.get('JWT_ACCESS_SECRET', { infer: true });
    this.key = deriveAesKey(raw);
  }

  list(workspaceId: string) {
    // Write-only secret storage: encrypted fields are never selected or returned.
    return this.prisma.credential.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      select: CREDENTIAL_SUMMARY_SELECT,
    });
  }

  async create(
    workspaceId: string,
    userId: string,
    input: CreateCredentialInput,
  ) {
    const encrypted = encryptSecret(input.secret, this.key);
    try {
      return await this.prisma.credential.create({
        data: {
          workspaceId,
          createdById: userId,
          name: input.name,
          type: input.type,
          ...encrypted,
        },
        select: CREDENTIAL_SUMMARY_SELECT,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException({
          code: 'CREDENTIAL_NAME_EXISTS',
          message: `Credential "${input.name}" đã tồn tại trong workspace`,
        });
      }
      throw error;
    }
  }

  async remove(workspaceId: string, id: string) {
    const { count } = await this.prisma.credential.deleteMany({
      where: { id, workspaceId },
    });
    if (count === 0) {
      throw new NotFoundException({
        code: 'CREDENTIAL_NOT_FOUND',
        message: 'Không tìm thấy credential',
      });
    }
  }
}
