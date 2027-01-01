import { z } from 'zod';
import { defineNode } from '../types';

const configSchema = z.object({
  method: z.enum(['ANY', 'GET', 'POST']).default('POST'),
  secret: z.string().max(200).optional(),
});

// Starts a workflow when an HTTP request hits /api/v1/webhooks/:workflowId.
export const triggerWebhookNode = defineNode({
  type: 'trigger.webhook',
  name: 'Webhook Trigger',
  category: 'trigger',
  description: 'Starts the workflow when an external HTTP webhook arrives.',
  configSchema,
  handles: ['default'],
  async execute({ input }) {
    return { output: input ?? {} };
  },
});
