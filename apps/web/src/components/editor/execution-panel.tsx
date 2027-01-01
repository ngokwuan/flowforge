"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  SkipForward,
  ChevronDown,
  ChevronRight,
  Ban,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { getAccessToken } from "@/lib/api/client";
import {
  cancelExecutionApi,
  getExecutionApi,
  resumeExecutionApi,
  type Execution,
} from "@/lib/api/executions";
import {
  explainExecutionAiApi,
  type ExplainExecutionResponse,
} from "@/lib/api/ai";
import { StatusBadge } from "@/components/workflows/status-badge";
import { Badge } from "@/components/ui/badge";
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

function formatDuration(start: string | null, end: string | null): string | null {
  if (!start || !end) return null;
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (Number.isNaN(ms) || ms < 0) return null;
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(2)} s`;
}

function formatJson(value: unknown): string {
  if (value === null || value === undefined) return "null";
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function ExecutionPanel({ executionId, onClose }: ExecutionPanelProps) {
  const workspace = useWorkspaceStore((s) => s.current);
  const queryClient = useQueryClient();
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});
  const [streamConnected, setStreamConnected] = useState(false);
  const [aiExplanation, setAiExplanation] =
    useState<ExplainExecutionResponse | null>(null);

  const { data: execution, isLoading } = useQuery({
    queryKey: ["execution", workspace?.id, executionId],
    queryFn: () => getExecutionApi(workspace!.id, executionId!),
    enabled: !!executionId && !!workspace,
    refetchInterval: (query) => {
      if (streamConnected) return false;
      const status = query.state.data?.status;
      if (status === "QUEUED" || status === "RUNNING") return 1500;
      return false;
    },
  });

  // Subscribe to SSE live progress stream when execution is active
  useEffect(() => {
    if (!executionId || !workspace) return;
    if (
      execution?.status === "SUCCESS" ||
      execution?.status === "FAILED" ||
      execution?.status === "CANCELLED"
    ) {
      return;
    }

    const controller = new AbortController();
    const token = getAccessToken();

    (async () => {
      try {
        const res = await fetch(
          `/api/v1/workspaces/${workspace.id}/executions/${executionId}/stream`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            credentials: "include",
            signal: controller.signal,
          },
        );
        if (!res.ok || !res.body) return;

        setStreamConnected(true);
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split("\n\n");
          buffer = frames.pop() ?? "";
          for (const frame of frames) {
            const dataLine = frame
              .split("\n")
              .find((l) => l.startsWith("data:"));
            if (!dataLine) continue;
            const raw = dataLine.slice(5).trim();
            if (!raw) continue;
            const snapshot = JSON.parse(raw) as Execution;
            queryClient.setQueryData(
              ["execution", workspace.id, executionId],
              snapshot,
            );
            if (
              snapshot.status === "SUCCESS" ||
              snapshot.status === "FAILED" ||
              snapshot.status === "CANCELLED"
            ) {
              queryClient.invalidateQueries({ queryKey: ["executions"] });
            }
          }
        }
      } catch {
        // Fallback polling remains active when SSE is unavailable
      } finally {
        setStreamConnected(false);
      }
    })();

    return () => {
      controller.abort();
      setStreamConnected(false);
    };
  }, [executionId, workspace, execution?.status, queryClient]);

  const cancelMutation = useMutation({
    mutationFn: () => cancelExecutionApi(workspace!.id, executionId!),
    onSuccess: (updated) => {
      queryClient.setQueryData(
        ["execution", workspace?.id, executionId],
        updated,
      );
      queryClient.invalidateQueries({ queryKey: ["executions"] });
      toast.info("Đã hủy lần chạy");
    },
    onError: () => {
      toast.error("Không thể hủy lần chạy");
    },
  });

  const resumeMutation = useMutation({
    mutationFn: () => resumeExecutionApi(workspace!.id, executionId!),
    onSuccess: (updated) => {
      setAiExplanation(null);
      queryClient.setQueryData(
        ["execution", workspace?.id, executionId],
        updated,
      );
      queryClient.invalidateQueries({ queryKey: ["executions"] });
      toast.success("Đã tiếp tục chạy lại từ bước lỗi");
    },
    onError: () => {
      toast.error("Không thể chạy lại từ bước lỗi");
    },
  });

  const explainMutation = useMutation({
    mutationFn: () => explainExecutionAiApi(workspace!.id, executionId!),
    onSuccess: (res) => {
      setAiExplanation(res);
    },
    onError: () => {
      toast.error("Không thể phân tích lỗi bằng AI");
    },
  });

  if (!executionId) return null;

  if (isLoading || !execution) {
    return (
      <div className="w-96 border-l bg-card flex items-center justify-center p-6">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const isRunning =
    execution.status === "QUEUED" || execution.status === "RUNNING";
  const isFailed = execution.status === "FAILED";
  const totalDuration = formatDuration(execution.startedAt, execution.finishedAt);

  const toggleStep = (nodeId: string) => {
    setExpandedSteps((prev) => ({ ...prev, [nodeId]: !prev[nodeId] }));
  };

  return (
    <div className="w-96 border-l bg-card flex flex-col h-full">
      <div className="flex items-center justify-between border-b p-4 gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold truncate">
              {execution.workflowName ?? "Execution"}
            </h3>
            <Badge variant="outline" className="text-[10px]">
              {execution.trigger}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground font-mono">
            {execution.id.slice(0, 8)}... · v{execution.workflowVersion}
            {totalDuration ? ` · ${totalDuration}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <StatusBadge status={execution.status} />
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </div>
      </div>

      {/* Timeline & Steps */}
      <div className="flex-1 overflow-auto p-4 space-y-4">
        <div className="text-xs text-muted-foreground space-y-1">
          <p>Queued: {formatDate(execution.queuedAt)}</p>
          {execution.startedAt && (
            <p>Started: {formatDate(execution.startedAt)}</p>
          )}
          {execution.finishedAt && (
            <p>Finished: {formatDate(execution.finishedAt)}</p>
          )}
        </div>

        {execution.input !== null && execution.input !== undefined && (
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Trigger Input
            </p>
            <pre className="max-h-32 overflow-auto rounded-lg border bg-muted/40 p-2 text-[11px] font-mono">
              {formatJson(execution.input)}
            </pre>
          </div>
        )}

        {execution.error && (
          <div className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive space-y-2">
            <p>{execution.error}</p>
            {isFailed && (
              <div className="flex items-center gap-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs bg-background text-foreground"
                  disabled={resumeMutation.isPending}
                  onClick={() => resumeMutation.mutate()}
                >
                  <RotateCcw className="mr-1.5 h-3 w-3" />
                  Chạy lại từ bước lỗi
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-7 text-xs"
                  disabled={explainMutation.isPending}
                  onClick={() => explainMutation.mutate()}
                >
                  <Sparkles className="mr-1.5 h-3 w-3" />
                  {explainMutation.isPending ? "Đang phân tích..." : "AI giải thích"}
                </Button>
              </div>
            )}
          </div>
        )}

        {aiExplanation && (
          <div className="rounded-lg border border-violet-300 bg-violet-50/70 dark:bg-violet-950/30 p-3 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-violet-700 dark:text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              Phân tích lỗi bằng AI
            </div>
            <p className="whitespace-pre-line text-foreground/90">
              {aiExplanation.explanation}
            </p>
            {aiExplanation.suggestions.length > 0 && (
              <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                {aiExplanation.suggestions.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Steps ({execution.steps.length})
          </p>
          {execution.steps.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">
              Đang chờ worker nhận việc...
            </p>
          ) : (
            execution.steps.map((step) => {
              const Icon = stepStatusIcon[step.status] ?? Clock;
              const isOpen = Boolean(expandedSteps[step.nodeId]);
              const duration = formatDuration(step.startedAt, step.finishedAt);

              return (
                <div
                  key={step.nodeId}
                  className="rounded-lg border overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleStep(step.nodeId)}
                    className="flex w-full items-center gap-2.5 p-2.5 text-left hover:bg-accent/50 transition-colors cursor-pointer"
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        stepStatusColor[step.status],
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {step.nodeId}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {step.nodeType}
                        {step.attempt > 1 ? ` · lần ${step.attempt}` : ""}
                        {duration ? ` · ${duration}` : ""}
                      </p>
                    </div>
                    {step.error && (
                      <span className="text-[10px] text-destructive font-medium">
                        Error
                      </span>
                    )}
                    {isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="border-t bg-muted/20 p-2.5 space-y-2 text-[11px]">
                      {step.error && (
                        <div className="rounded bg-destructive/10 p-2 text-destructive">
                          {step.error}
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-muted-foreground mb-1">
                          Input
                        </p>
                        <pre className="max-h-36 overflow-auto rounded bg-background border p-2 font-mono">
                          {formatJson(step.input)}
                        </pre>
                      </div>
                      <div>
                        <p className="font-medium text-muted-foreground mb-1">
                          Output
                        </p>
                        <pre className="max-h-48 overflow-auto rounded bg-background border p-2 font-mono">
                          {formatJson(step.output)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {isRunning && (
        <div className="border-t p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {streamConnected ? "Đang stream trực tiếp..." : "Đang theo dõi..."}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            disabled={cancelMutation.isPending}
            onClick={() => cancelMutation.mutate()}
          >
            <Ban className="mr-1.5 h-3.5 w-3.5" />
            Hủy chạy
          </Button>
        </div>
      )}
    </div>
  );
}
