import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { normalizeNodeConfigs } from '@flowforge/node-sdk';
import {
  workflowDefinitionSchema,
  type WorkflowDefinition,
  type WorkflowEdge,
  type WorkflowNode,
} from '@flowforge/shared';
import type { Env } from '../common/pipes/env-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';

export interface GeneratedWorkflow {
  name: string;
  description: string;
  definition: WorkflowDefinition;
  provider: string;
}

function buildMockWorkflow(prompt: string): {
  name: string;
  description: string;
  definition: WorkflowDefinition;
} {
  const lower = prompt.toLowerCase();
  const nodes: WorkflowNode[] = [];
  const edges: WorkflowEdge[] = [];

  // 1. Trigger detection
  const isCron =
    /cron|schedule|every|morning|daily|lịch|hàng ngày|mỗi ngày|sáng/.test(
      lower,
    );
  const isWebhook = /webhook|hook|event|callback/.test(lower);

  const triggerNode: WorkflowNode = isCron
    ? {
        id: 'trigger-1',
        type: 'trigger.cron',
        name: 'Schedule Trigger',
        config: { cron: '0 8 * * *', timezone: 'Asia/Ho_Chi_Minh' },
        position: { x: 80, y: 140 },
      }
    : isWebhook
      ? {
          id: 'trigger-1',
          type: 'trigger.webhook',
          name: 'Webhook Trigger',
          config: { method: 'POST' },
          position: { x: 80, y: 140 },
        }
      : {
          id: 'trigger-1',
          type: 'trigger.manual',
          name: 'Manual Trigger',
          config: {},
          position: { x: 80, y: 140 },
        };
  nodes.push(triggerNode);

  let prevId = triggerNode.id;
  let x = 360;

  const pushChain = (node: Omit<WorkflowNode, 'position'>) => {
    nodes.push({ ...node, position: { x, y: 140 } });
    edges.push({
      id: `e-${nodes.length}`,
      source: prevId,
      target: node.id,
    });
    prevId = node.id;
    x += 270;
  };

  if (/http|api|fetch|order|lấy|gọi|request|get |post /.test(lower)) {
    pushChain({
      id: 'http-1',
      type: 'http.request',
      name: 'Fetch API Data',
      config: {
        method: 'GET',
        url: 'https://jsonplaceholder.typicode.com/posts/1',
        headers: {},
        timeoutMs: 10000,
        failOnError: true,
      },
    });
  }

  if (/transform|map|chuyển đổi|format/.test(lower)) {
    pushChain({
      id: 'transform-1',
      type: 'logic.transform',
      name: 'Transform Payload',
      config: {
        mappings: { processedAt: 'now', source: `{{steps.${prevId}.output}}` },
        keepInput: true,
      },
    });
  }

  if (/js|javascript|code|tính/.test(lower)) {
    pushChain({
      id: 'code-1',
      type: 'code.javascript',
      name: 'Process Data (JS)',
      config: {
        code: '// input chứa dữ liệu từ bước trước\nreturn { processed: true, input };',
        timeoutMs: 2000,
      },
    });
  }

  if (/ai|summar|classif|extract|tóm tắt|phân loại|trích xuất/.test(lower)) {
    const task = /classif|phân loại/.test(lower)
      ? 'classify'
      : /extract|trích xuất/.test(lower)
        ? 'extract'
        : 'summarize';
    pushChain({
      id: 'ai-1',
      type: 'ai.run',
      name: 'AI Process',
      config: {
        task,
        prompt: prompt.slice(0, 300),
        categories: task === 'classify' ? ['important', 'normal'] : [],
        fields: task === 'extract' ? ['title', 'summary'] : [],
      },
    });
  }

  if (/if|nếu|condition|điều kiện/.test(lower)) {
    const ifId = 'if-1';
    nodes.push({
      id: ifId,
      type: 'logic.if',
      name: 'Check Condition',
      config: { left: `{{steps.${prevId}.output}}`, operator: 'isNotEmpty' },
      position: { x, y: 140 },
    });
    edges.push({ id: `e-${nodes.length}`, source: prevId, target: ifId });
    x += 270;

    if (/telegram|tele|nhắn/.test(lower)) {
      nodes.push({
        id: 'telegram-1',
        type: 'telegram.send',
        name: 'Send Telegram',
        config: {
          botToken: 'mock:bot-token',
          chatId: '123456',
          text: `Kết quả: {{steps.${prevId}.output}}`,
          parseMode: 'None',
        },
        position: { x, y: 60 },
      });
      edges.push({
        id: `e-${nodes.length}`,
        source: ifId,
        target: 'telegram-1',
        sourceHandle: 'true',
      });
    } else {
      nodes.push({
        id: 'email-1',
        type: 'email.send',
        name: 'Send Notification',
        config: {
          to: 'team@example.com',
          subject: 'FlowForge Alert',
          body: `Dữ liệu: {{steps.${prevId}.output}}`,
        },
        position: { x, y: 60 },
      });
      edges.push({
        id: `e-${nodes.length}`,
        source: ifId,
        target: 'email-1',
        sourceHandle: 'true',
      });
    }
  } else {
    if (/telegram|tele/.test(lower)) {
      pushChain({
        id: 'telegram-1',
        type: 'telegram.send',
        name: 'Send Telegram',
        config: {
          botToken: 'mock:bot-token',
          chatId: '123456',
          text: `Thông báo tự động: {{steps.${prevId}.output}}`,
          parseMode: 'None',
        },
      });
    }
    if (/email|mail|gửi thư/.test(lower)) {
      pushChain({
        id: 'email-1',
        type: 'email.send',
        name: 'Send Email',
        config: {
          to: 'team@example.com',
          subject: 'FlowForge Report',
          body: `Nội dung: {{steps.${prevId}.output}}`,
        },
      });
    }
  }

  // Ensure at least 1 action node if prompt was generic
  if (nodes.length === 1) {
    pushChain({
      id: 'ai-1',
      type: 'ai.run',
      name: 'AI Summarize',
      config: {
        task: 'summarize',
        prompt: prompt.slice(0, 300),
      },
    });
  }

  return {
    name: prompt.trim().slice(0, 48) || 'AI Generated Workflow',
    description: `Tạo từ mô tả AI: ${prompt.trim().slice(0, 140)}`,
    definition: { nodes, edges },
  };
}

@Injectable()
export class AiService {
  private readonly provider: string;
  private readonly apiKey: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService<Env, true>,
  ) {
    this.provider = config.get('LLM_PROVIDER', { infer: true }) ?? 'mock';
    this.apiKey = config.get('LLM_API_KEY', { infer: true })?.trim() ?? '';
  }

  async generateWorkflow(prompt: string): Promise<GeneratedWorkflow> {
    if (this.provider !== 'mock' && this.apiKey) {
      const llmDraft = await this.tryLlmGenerate(prompt);
      if (llmDraft) {
        return { ...llmDraft, provider: this.provider };
      }
    }

    const mock = buildMockWorkflow(prompt);
    const normalized = normalizeNodeConfigs(mock.definition);
    const def = normalized.ok ? normalized.definition : mock.definition;
    return {
      name: mock.name,
      description: mock.description,
      definition: def,
      provider: 'mock',
    };
  }

  async explainExecution(workspaceId: string, executionId: string) {
    const execution = await this.prisma.execution.findFirst({
      where: { id: executionId, workspaceId },
      select: {
        id: true,
        status: true,
        error: true,
        workflow: { select: { name: true } },
        steps: {
          orderBy: { nodeId: 'asc' },
          select: {
            nodeId: true,
            nodeType: true,
            status: true,
            attempt: true,
            error: true,
          },
        },
      },
    });

    if (!execution) {
      throw new NotFoundException({
        code: 'EXECUTION_NOT_FOUND',
        message: 'Không tìm thấy lần chạy',
      });
    }

    const failedSteps = execution.steps.filter((s) => s.status === 'FAILED');
    if (failedSteps.length === 0 && !execution.error) {
      return {
        provider: this.provider,
        explanation: `Lần chạy của workflow "${execution.workflow.name}" hiện đang ở trạng thái ${execution.status} và không ghi nhận lỗi ở bước nào.`,
        suggestions: [],
      };
    }

    const summaryLines = failedSteps.map(
      (s) =>
        `- Node \`${s.nodeId}\` (${s.nodeType}, thử ${s.attempt} lần): ${s.error ?? 'Lỗi không xác định'}`,
    );

    const suggestions: string[] = [];
    for (const step of failedSteps) {
      const err = (step.error ?? '').toLowerCase();
      if (err.includes('bị chặn') || err.includes('nội bộ')) {
        suggestions.push(
          `Kiểm tra URL trong node "${step.nodeId}": FlowForge chặn IP mạng nội bộ/localhost để chống SSRF.`,
        );
      } else if (err.includes('biểu thức') || err.includes('không tìm thấy giá trị')) {
        suggestions.push(
          `Kiểm tra lại đường dẫn template {{steps...}} trong node "${step.nodeId}" xem có khớp với output của node trước không.`,
        );
      } else if (err.includes('401') || err.includes('403') || err.includes('token')) {
        suggestions.push(
          `Kiểm tra lại API Key / Token hoặc Header xác thực trong cấu hình node "${step.nodeId}".`,
        );
      } else if (err.includes('javascript')) {
        suggestions.push(
          `Kiểm tra cú pháp JavaScript hoặc dữ liệu \`input\` trong node "${step.nodeId}".`,
        );
      } else {
        suggestions.push(
          `Kiểm tra lại cấu hình và đầu vào của node "${step.nodeId}", sau đó nhấn "Chạy lại từ bước lỗi".`,
        );
      }
    }

    return {
      provider: 'diagnostic',
      explanation: [
        `Workflow "${execution.workflow.name}" thất bại (${execution.error ?? 'Step failed'}).`,
        ...summaryLines,
      ].join('\n'),
      suggestions,
    };
  }

  private async tryLlmGenerate(prompt: string): Promise<{
    name: string;
    description: string;
    definition: WorkflowDefinition;
  } | null> {
    try {
      const system =
        'Generate valid FlowForge JSON: {"name":string,"description":string,"definition":{"nodes":[{"id":string,"type":"trigger.manual"|"trigger.cron"|"trigger.webhook"|"http.request"|"logic.if"|"logic.transform"|"code.javascript"|"telegram.send"|"email.send"|"ai.run","name":string,"config":object,"position":{"x":number,"y":number}}],"edges":[{"id":string,"source":string,"target":string,"sourceHandle"?:string}]}}. Exactly 1 trigger node and all nodes reachable from trigger.';

      let rawText = '';
      if (this.provider === 'openai') {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: prompt },
            ],
          }),
          signal: AbortSignal.timeout(20_000),
        });
        if (!res.ok) return null;
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        rawText = json.choices?.[0]?.message?.content ?? '';
      } else if (this.provider === 'gemini') {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(this.apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: `${system}\n\nRequest: ${prompt}` }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
            signal: AbortSignal.timeout(20_000),
          },
        );
        if (!res.ok) return null;
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      } else {
        return null;
      }

      const parsed = JSON.parse(rawText) as {
        name?: string;
        description?: string;
        definition?: unknown;
      };
      const defCheck = workflowDefinitionSchema.safeParse(parsed.definition);
      if (!defCheck.success) return null;
      const norm = normalizeNodeConfigs(defCheck.data);
      if (!norm.ok) return null;

      return {
        name: parsed.name?.trim() || prompt.slice(0, 48),
        description: parsed.description?.trim() || '',
        definition: norm.definition,
      };
    } catch {
      return null;
    }
  }
}
