"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  Zap,
  Globe,
  GitBranch,
  Code,
  Mail,
  Clock,
  Webhook,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const iconMap: Record<string, LucideIcon> = {
  "trigger.manual": Zap,
  "trigger.webhook": Webhook,
  "trigger.cron": Clock,
  "http.request": Globe,
  "logic.if": GitBranch,
  "code.javascript": Code,
  "email.send": Mail,
};

const colorMap: Record<string, string> = {
  trigger: "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40",
  http: "border-blue-400 bg-blue-50 dark:bg-blue-950/40",
  logic: "border-amber-400 bg-amber-50 dark:bg-amber-950/40",
  code: "border-purple-400 bg-purple-50 dark:bg-purple-950/40",
  email: "border-pink-400 bg-pink-50 dark:bg-pink-950/40",
};

interface CustomNodeData {
  label: string;
  nodeType: string;
  [key: string]: unknown;
}

function CustomNodeComponent({ data, selected }: NodeProps & { data: CustomNodeData }) {
  const group = (data.nodeType ?? "").split(".")[0];
  const Icon = iconMap[data.nodeType] ?? Zap;
  const isTrigger = (data.nodeType ?? "").startsWith("trigger.");
  const colorClass = colorMap[group] ?? "border-gray-300 bg-gray-50 dark:bg-gray-900/40";

  return (
    <>
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-3 !w-3 !border-2 !border-white !bg-gray-400"
        />
      )}
      <div
        className={cn(
          "min-w-[160px] rounded-xl border-2 px-4 py-3 shadow-sm transition-shadow",
          colorClass,
          selected && "ring-2 ring-primary ring-offset-2 shadow-lg",
        )}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/80 dark:bg-black/20 shadow-sm">
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{data.label}</p>
            <p className="truncate text-[10px] text-muted-foreground">
              {data.nodeType}
            </p>
          </div>
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-white !bg-primary"
      />
    </>
  );
}

export const CustomNode = memo(CustomNodeComponent);
