import { fetch } from 'undici';
import { z } from 'zod';
import { defineNode, NodeExecutionError } from '../types';

const configSchema = z.object({
  task: z.enum(['summarize', 'classify', 'extract']).default('summarize'),
  prompt: z.string().trim().min(1, 'Cần hướng dẫn (prompt) cho AI').max(4000),
  categories: z.array(z.string().trim().min(1)).default([]),
  fields: z.array(z.string().trim().min(1)).default([]),
  text: z.string().max(30_000).optional(),
});

const summaryOutputSchema = z.object({
  task: z.literal('summarize'),
  summary: z.string(),
  keyPoints: z.array(z.string()),
});

const classifyOutputSchema = z.object({
  task: z.literal('classify'),
  label: z.string(),
  confidence: z.number().min(0).max(1),
  reason: z.string(),
});

const extractOutputSchema = z.object({
  task: z.literal('extract'),
  data: z.record(z.string(), z.unknown()),
});

function runMockAi(
  config: z.infer<typeof configSchema>,
  sourceText: string,
): Record<string, unknown> {
  const snippet = sourceText.replace(/\s+/g, ' ').trim().slice(0, 180);

  if (config.task === 'classify') {
    const labels =
      config.categories.length > 0 ? config.categories : ['general', 'urgent'];
    const lowered = sourceText.toLowerCase();
    const matched =
      labels.find((l) => lowered.includes(l.toLowerCase())) ?? labels[0];
    return classifyOutputSchema.parse({
      task: 'classify',
      label: matched,
      confidence: 0.9,
      reason: `Phân loại dựa trên nội dung đầu vào theo yêu cầu: "${config.prompt.slice(0, 80)}"`,
    });
  }

  if (config.task === 'extract') {
    const extracted: Record<string, unknown> = {};
    const targetFields =
      config.fields.length > 0 ? config.fields : ['summary', 'length'];
    for (const field of targetFields) {
      extracted[field] =
        field === 'length' ? sourceText.length : snippet || 'N/A';
    }
    return extractOutputSchema.parse({
      task: 'extract',
      data: extracted,
    });
  }

  return summaryOutputSchema.parse({
    task: 'summarize',
    summary: snippet
      ? `[Mock AI] Tóm tắt (${config.prompt}): ${snippet}`
      : `[Mock AI] Đã xử lý theo yêu cầu: ${config.prompt}`,
    keyPoints: snippet ? [snippet.slice(0, 90)] : ['Không có dữ liệu đầu vào'],
  });
}

async function callLlmJson(
  provider: string,
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  signal: AbortSignal,
): Promise<unknown> {
  const timeoutSignal = AbortSignal.any([signal, AbortSignal.timeout(25_000)]);

  if (provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: timeoutSignal,
    });
    if (!res.ok) {
      throw new NodeExecutionError(`OpenAI API lỗi ${res.status}`, {
        retryable: res.status >= 500 || res.status === 429,
      });
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return JSON.parse(data.choices?.[0]?.message?.content ?? '{}');
  }

  if (provider === 'gemini') {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            { parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] },
          ],
          generationConfig: { responseMimeType: 'application/json' },
        }),
        signal: timeoutSignal,
      },
    );
    if (!res.ok) {
      throw new NodeExecutionError(`Gemini API lỗi ${res.status}`, {
        retryable: res.status >= 500 || res.status === 429,
      });
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    return JSON.parse(raw);
  }

  throw new NodeExecutionError(`LLM_PROVIDER "${provider}" chưa hỗ trợ`);
}

export const aiRunNode = defineNode({
  type: 'ai.run',
  name: 'AI Structured',
  category: 'ai',
  description: 'Runs AI summarize, classify, or structured JSON extraction.',
  configSchema,
  handles: ['default'],
  async execute({ config, input, signal }) {
    if (signal.aborted) {
      throw new NodeExecutionError('Bước đã bị hủy');
    }

    const sourceText =
      config.text && config.text.trim() !== ''
        ? config.text
        : typeof input === 'string'
          ? input
          : JSON.stringify(input ?? {});

    const provider = (process.env.LLM_PROVIDER ?? 'mock').toLowerCase();
    const apiKey = process.env.LLM_API_KEY?.trim();

    if (provider === 'mock' || !apiKey) {
      return { output: runMockAi(config, sourceText) };
    }

    const schemaHint =
      config.task === 'classify'
        ? `{"task":"classify","label":string (one of: ${config.categories.join(', ') || 'any'}),"confidence":number 0..1,"reason":string}`
        : config.task === 'extract'
          ? `{"task":"extract","data":{${config.fields.map((f) => `"${f}":...`).join(',')}}}`
          : '{"task":"summarize","summary":string,"keyPoints":string[]}';

    const systemPrompt = `Return ONLY valid JSON matching this schema: ${schemaHint}`;
    const userPrompt = `Instruction: ${config.prompt}\n\nInput:\n${sourceText.slice(0, 12_000)}`;

    const raw = await callLlmJson(
      provider,
      apiKey,
      systemPrompt,
      userPrompt,
      signal,
    );

    const validator =
      config.task === 'classify'
        ? classifyOutputSchema
        : config.task === 'extract'
          ? extractOutputSchema
          : summaryOutputSchema;

    const validated = validator.safeParse(raw);
    if (!validated.success) {
      throw new NodeExecutionError('AI trả về JSON không đúng cấu trúc yêu cầu', {
        retryable: true,
      });
    }

    return { output: validated.data };
  },
});
