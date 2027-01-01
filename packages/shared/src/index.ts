import { z } from 'zod';

export const Role = z.enum(['OWNER', 'EDITOR', 'VIEWER']);
export type Role = z.infer<typeof Role>;

export const registerSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(1).max(100),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;
export * from './workspaces';
export * from './workflow';
export * from './queue';
export * from './execution-api';
export * from './workflow-api';
export * from './ai-api';
export * from './credential-api';
