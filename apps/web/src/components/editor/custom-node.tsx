'use client';

import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  Zap,
  Globe,
  GitBranch,
  Code,
  Clock,
  Webhook,
  SlidersHorizontal,
  Send,
  Mail,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const iconMap: Record<string, LucideIcon> = {
  'trigger.manual': Zap,
  'trigger.cron': Clock,
  'trigger.webhook': Webhook,
  'http.request': Globe,
  'logic.if': GitBranch,
  'logic.transform': SlidersHorizontal,
  'code.javascript': Code,
  'telegram.send': Send,
  'email.send': Mail,
  'ai.run': Sparkles,
};

const colorMap: Record<string, string> = {
  trigger: 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40',
  http: 'border-blue-400 bg-blue-50 dark:bg-blue-950/40',
  logic: 'border-amber-400 bg-amber-50 dark:bg-amber-950/40',
  code: 'border-purple-400 bg-purple-50 dark:bg-purple-950/40',
  telegram: 'border-sky-400 bg-sky-50 dark:bg-sky-950/40',
  email: 'border-pink-400 bg-pink-50 dark:bg-pink-950/40',
  ai: 'border-violet-400 bg-violet-50 dark:bg-violet-950/40',
};

interface CustomNodeData {
  label: string;
  nodeType: string;
  config?: Record<string, unknown>;
  [key: string]: unknown;
}

function getConfigSummary(
  nodeType: string,
  config?: Record<string, unknown>,
): string | null {
  if (!config) return null;
  switch (nodeType) {
    case 'trigger.cron':
      return typeof config.cron === 'string' && config.cron
        ? `${config.cron}${typeof config.timezone === 'string' ? ` (${config.timezone})` : ''}`
        : 'Chưa cài lịch';
    case 'trigger.webhook': {
      const m = typeof config.method === 'string' ? config.method : 'POST';
      return `${m} Webhook`;
    }
    case 'http.request': {
      const method = typeof config.method === 'string' ? config.method : 'GET';
      const url = typeof config.url === 'string' ? config.url : '';
      return url ? `${method} ${url}` : `${method} (chưa có URL)`;
    }
    case 'logic.if': {
      const op = typeof config.operator === 'string' ? config.operator : '';
      return op ? `Điều kiện: ${op}` : 'Chưa đặt điều kiện';
    }
    case 'logic.transform': {
      const count =
        config.mappings && typeof config.mappings === 'object'
          ? Object.keys(config.mappings as object).length
          : 0;
      return `Map ${count} trường`;
    }
    case 'code.javascript': {
      const lines =
        typeof config.code === 'string'
          ? config.code.trim().split('\n').length
          : 0;
      return lines > 0 ? `JS (${lines} dòng)` : 'Chưa có code';
    }
    case 'telegram.send':
      return typeof config.chatId === 'string' && config.chatId
        ? `Chat: ${config.chatId}`
        : 'Chưa nhập Chat ID';
    case 'email.send':
      return typeof config.to === 'string' && config.to
        ? `Tới: ${config.to}`
        : 'Chưa nhập người nhận';
    case 'ai.run': {
      const task = typeof config.task === 'string' ? config.task : 'summarize';
      return `AI: ${task}`;
    }
    default:
      return null;
  }
}

function CustomNodeComponent({
  data,
  selected,
}: NodeProps & { data: CustomNodeData }) {
  const group = (data.nodeType ?? '').split('.')[0];
  const Icon = iconMap[data.nodeType] ?? Zap;
  const isTrigger = (data.nodeType ?? '').startsWith('trigger.');
  const colorClass =
    colorMap[group] ?? 'border-gray-300 bg-gray-50 dark:bg-gray-900/40';
  const summary = getConfigSummary(data.nodeType, data.config);

  return (
    <>
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-3 !w-3 !border-2 !border-white !bg-gray-400"
        />
      )}
      {data.nodeType === 'logic.if' ? (
        <>
          <Handle
            id="true"
            type="source"
            position={Position.Right}
            style={{ top: '30%' }}
            title="Nhánh Đúng (true)"
            className="!h-3 !w-3 !border-2 !border-white !bg-emerald-500"
          />
          <Handle
            id="false"
            type="source"
            position={Position.Right}
            style={{ top: '70%' }}
            title="Nhánh Sai (false)"
            className="!h-3 !w-3 !border-2 !border-white !bg-red-500"
          />
        </>
      ) : (
        <Handle
          type="source"
          position={Position.Right}
          className="!h-3 !w-3 !border-2 !border-white !bg-primary"
        />
      )}
      <div
        className={cn(
          'min-w-[180px] max-w-[240px] rounded-xl border-2 px-4 py-3 shadow-sm transition-shadow cursor-pointer',
          colorClass,
          selected && 'ring-2 ring-primary ring-offset-2 shadow-lg',
        )}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/80 dark:bg-black/20 shadow-sm">
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{data.label}</p>
            <p className="truncate text-[10px] text-muted-foreground">
              {data.nodeType}
            </p>
            {summary && (
              <p className="mt-0.5 truncate text-[11px] font-mono text-foreground/75">
                {summary}
              </p>
            )}
          </div>
        </div>
        {data.nodeType === 'logic.if' && (
          <div className="mt-1.5 flex flex-col items-end text-[9px] font-semibold leading-tight">
            <span className="text-emerald-600">true</span>
            <span className="text-red-500">false</span>
          </div>
        )}
      </div>
    </>
  );
}

export const CustomNode = memo(CustomNodeComponent);
