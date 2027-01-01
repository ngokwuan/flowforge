import { fetch } from 'undici';
import { z } from 'zod';
import { defineNode, NodeExecutionError } from '../types';

const configSchema = z.object({
  to: z.string().trim().email('Email người nhận không hợp lệ'),
  subject: z.string().trim().min(1, 'Cần tiêu đề email').max(300),
  body: z.string().min(1, 'Nội dung email không được trống').max(20_000),
  from: z
    .string()
    .trim()
    .max(200)
    .default('FlowForge <noreply@flowforge.local>'),
});

export const emailSendNode = defineNode({
  type: 'email.send',
  name: 'Send Email',
  category: 'integration',
  description: 'Sends an email via Resend API or simulates locally in dev mode.',
  configSchema,
  handles: ['default'],
  async execute({ config, signal }) {
    if (signal.aborted) {
      throw new NodeExecutionError('Bước đã bị hủy');
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      return {
        output: {
          sent: true,
          mode: 'simulated',
          to: config.to,
          from: config.from,
          subject: config.subject,
          preview: config.body.slice(0, 200),
          sentAt: new Date().toISOString(),
        },
      };
    }

    let response;
    try {
      response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: config.from,
          to: [config.to],
          subject: config.subject,
          text: config.body,
        }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
      });
    } catch (error) {
      if (signal.aborted) throw new NodeExecutionError('Bước đã bị hủy');
      throw new NodeExecutionError(
        `Lỗi kết nối dịch vụ email: ${error instanceof Error ? error.message : String(error)}`,
        { retryable: true },
      );
    }

    const data = (await response.json().catch(() => null)) as {
      id?: string;
      message?: string;
    } | null;

    if (!response.ok) {
      throw new NodeExecutionError(
        `Gửi email thất bại (${response.status}): ${data?.message ?? 'Unknown error'}`,
        { retryable: response.status >= 500 || response.status === 429 },
      );
    }

    return {
      output: {
        sent: true,
        mode: 'resend',
        id: data?.id ?? null,
        to: config.to,
        subject: config.subject,
        sentAt: new Date().toISOString(),
      },
    };
  },
});
