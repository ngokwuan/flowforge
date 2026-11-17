"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  SkipForward,
} from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { getExecutionApi } from "@/lib/api/executions";
import { StatusBadge } from "@/components/workflows/status-badge";
import { Button } from "@/components/ui/button";
import { cn, formatDate } from "@/lib/utils";

interface ExecutionPanelProps {
  executionId: string | null;
  onClose: () => void;
}

const stepStatusIcon: Record<string, typeof CheckCircle2> = {
  PENDING: Clock,
  RUNNING: Loader2,
  SUCCESS: CheckCircle2,
  FAILED: XCircle,
  SKIPPED: SkipForward,
};

const stepStatusColor: Record<string, string> = {
  PENDING: "text-gray-400",
  RUNNING: "text-blue-500 animate-spin",
  SUCCESS: "text-emerald-500",
  FAILED: "text-red-500",
  SKIPPED: "text-gray-400",
};

export function ExecutionPanel({ executionId, onClose }: ExecutionPanelProps) {
  const workspace = useWorkspaceStore((s) => s.current);

  const { data: execution } = useQuery({
    queryKey: ["execution", executionId],
    queryFn: () => getExecutionApi(workspace!.id, executionId!),
    enabled: !!executionId && !!workspace,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "QUEUED" || status === "RUNNING") return 1000;
      return false;
    },
  });

  if (!executionId || !execution) return null;

  const isRunning = execution.status === "QUEUED" || execution.status === "RUNNING";

  return (
    <div className="w-80 border-l bg-card flex flex-col">
      <div className="flex items-center justify-between border-b p-4">
        <div>
          <h3 className="text-sm font-semibold">Execution</h3>
          <p className="text-xs text-muted-foreground font-mono">
            {execution.id.slice(0, 8)}...
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={execution.status} />
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </div>
      </div>

      {/* Timeline */}
      <div className="flex-1 overflow-auto p-4 space-y-3">
        <div className="text-xs text-muted-foreground space-y-1">
          <p>Queued: {formatDate(execution.queuedAt)}</p>
          {execution.startedAt && (
            <p>Started: {formatDate(execution.startedAt)}</p>
          )}
          {execution.finishedAt && (
            <p>Finished: {formatDate(execution.finishedAt)}</p>
          )}
        </div>

        {execution.error && (
          <div className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
            {execution.error}
          </div>
        )}

        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Steps</p>
          {execution.steps.map((step) => {
            const Icon = stepStatusIcon[step.status] ?? Clock;
            return (
              <div
                key={step.nodeId}
                className="flex items-center gap-2.5 rounded-lg border p-2.5"
              >
                <Icon
                  className={cn("h-4 w-4 shrink-0", stepStatusColor[step.status])}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{step.nodeId}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {step.nodeType}
                  </p>
                </div>
                {step.error && (
                  <span className="text-[10px] text-destructive">Error</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {isRunning && (
        <div className="border-t p-4">
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Đang theo dõi...
          </div>
        </div>
      )}
    </div>
  );
}
