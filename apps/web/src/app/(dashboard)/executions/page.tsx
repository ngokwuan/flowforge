"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Activity, Clock, ExternalLink } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { listExecutionsApi } from "@/lib/api/executions";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/workflows/status-badge";
import { ExecutionPanel } from "@/components/editor/execution-panel";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function ExecutionsPage() {
  const workspace = useWorkspaceStore((s) => s.current);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["executions", workspace?.id],
    queryFn: () => listExecutionsApi(workspace!.id, { limit: 50 }),
    enabled: !!workspace,
    refetchInterval: 5000,
  });

  const executions = data?.items ?? [];

  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 overflow-auto p-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Executions</h1>
          <p className="text-muted-foreground mt-1">
            Lịch sử thực thi workflow trong workspace
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : executions.length === 0 ? (
          <Card className="flex flex-col items-center justify-center py-16">
            <Activity className="h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-medium">Chưa có lần chạy nào</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Hãy mở một workflow và nhấn &quot;Chạy&quot; để xem kết quả ở đây
            </p>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {executions.map((exec) => (
              <Card
                key={exec.id}
                onClick={() => setSelectedId(exec.id)}
                className={`cursor-pointer transition-all hover:border-primary/40 ${
                  selectedId === exec.id ? "border-primary ring-1 ring-primary" : ""
                }`}
              >
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm truncate">
                        {exec.workflowName ?? exec.workflowId}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {exec.trigger}
                      </Badge>
                      <span className="text-xs text-muted-foreground font-mono">
                        v{exec.workflowVersion}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDate(exec.queuedAt)}
                      </span>
                      <span className="font-mono">{exec.id.slice(0, 8)}</span>
                      {exec.error && (
                        <span className="truncate text-destructive max-w-md">
                          {exec.error}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={exec.status} />
                    <Link
                      href={`/workflows/${exec.workflowId}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-muted-foreground hover:text-foreground"
                      title="Mở workflow"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {selectedId && (
        <ExecutionPanel
          executionId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
