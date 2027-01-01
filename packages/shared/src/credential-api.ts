import { z } from 'zod';

export const createCredentialSchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: z
    .enum(['http_bearer', 'telegram_bot', 'smtp_resend', 'llm_api', 'custom'])
    .default('custom'),
  secret: z.string().min(1, 'Giá trị bí mật không được để trống').max(4096),
});
export type CreateCredentialInput = z.infer<typeof createCredentialSchema>;
