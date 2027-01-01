import { z } from 'zod';

export const generateWorkflowSchema = z.object({
  prompt: z.string().trim().min(5, 'Mô tả cần ít nhất 5 ký tự').max(2000),
});
export type GenerateWorkflowInput = z.infer<typeof generateWorkflowSchema>;

export const explainExecutionSchema = z.object({
  executionId: z.string().min(1).max(100),
});
export type ExplainExecutionInput = z.infer<typeof explainExecutionSchema>;
