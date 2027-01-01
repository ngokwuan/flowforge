import { fetch } from 'undici';
import { z } from 'zod';
import { defineNode, NodeExecutionError } from '../types';

const configSchema = z.object({
  botToken: z.string().trim().min(1, 'Cần Telegram Bot Token').max(256),
  chatId: z.string().trim().min(1, 'Cần Chat ID').max(128),
  text: z.string().min(1, 'Nội dung tin nhắn không được trống').max(4096),
  parseMode: z.enum(['None', 'HTML', 'Markdown']).default('None'),
});

export const telegramSendNode = defineNode({
  type: 'telegram.send',
  name: 'Telegram Send',
  category: 'integration',
  description: 'Sends a message to a Telegram chat or channel via Bot API.',
  configSchema,
  handles: ['default'],
  async execute({ config, signal }) {
    if (signal.aborted) {
      throw new NodeExecutionError('Bước đã bị hủy');
    }

    // Allows testing workflows locally without hitting Telegram servers.
    if (config.botToken.startsWith('mock:')) {
      return {
        output: {
          sent: true,
          mode: 'mock',
          chatId: config.chatId,
          text: config.text,
          sentAt: new Date().toISOString(),
        },
      };
    }

    const endpoint = `https://api.telegram.org/bot${encodeURIComponent(config.botToken)}/sendMessage`;
    const payload: Record<string, unknown> = {
      chat_id: config.chatId,
      text: config.text,
    };
    if (config.parseMode !== 'None') {
      payload.parse_mode = config.parseMode;
    }

    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
      });
    } catch (error) {
      if (signal.aborted) throw new NodeExecutionError('Bước đã bị hủy');
      throw new NodeExecutionError(
        `Không thể kết nối Telegram API: ${error instanceof Error ? error.message : String(error)}`,
        { retryable: true },
      );
    }

    const data = (await response.json().catch(() => null)) as {
      ok?: boolean;
      description?: string;
      result?: { message_id?: number };
    } | null;

    if (!response.ok || !data?.ok) {
      const retryable = response.status >= 500 || response.status === 429;
      throw new NodeExecutionError(
        `Telegram API lỗi (${response.status}): ${data?.description ?? 'Thất bại'}`,
        { retryable },
      );
    }

    return {
      output: {
        sent: true,
        mode: 'live',
        chatId: config.chatId,
        messageId: data.result?.message_id ?? null,
        sentAt: new Date().toISOString(),
      },
    };
  },
});
