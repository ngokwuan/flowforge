import { z } from 'zod';
import { defineNode } from '../types';

const CRON_FIELD_REGEX = /^(\S+\s+){4}\S+$/;

const configSchema = z.object({
  cron: z
    .string()
    .trim()
    .min(1, 'Biểu thức cron không được để trống')
    .max(100)
    .refine((value) => CRON_FIELD_REGEX.test(value), {
      message: 'Biểu thức cron phải gồm 5 phần (vd: "0 9 * * *")',
    })
    .default('0 * * * *'),
  timezone: z.string().trim().min(1).max(64).default('Asia/Ho_Chi_Minh'),
});

// Starts a workflow on a recurring cron schedule.
export const triggerCronNode = defineNode({
  type: 'trigger.cron',
  name: 'Schedule Trigger',
  category: 'trigger',
  description: 'Runs the workflow automatically on a cron schedule.',
  configSchema,
  handles: ['default'],
  async execute({ config, input }) {
    return {
      output: {
        ...(typeof input === 'object' && input !== null ? input : {}),
        scheduledAt: new Date().toISOString(),
        cron: config.cron,
        timezone: config.timezone,
      },
    };
  },
});
