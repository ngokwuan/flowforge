"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Workflow as WorkflowIcon, Clock } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { listWorkflowsApi } from "@/lib/api/workflows";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateWorkflowDialog } from "@/components/workflows/create-workflow-dialog";
import { AiWorkflowDialog } from "@/components/workflows/ai-workflow-dialog";

export default function WorkflowsPage() {
  const workspace = useWorkspaceStore((s) => s.current);

  const { data, isLoading } = useQuery({
    queryKey: ["workflows", workspace?.id],
    queryFn: () => listWorkflowsApi(workspace!.id),
    enabled: !!workspace,
  });

  const workflows = data?.items ?? [];

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Workflows</h1>
          <p className="text-muted-foreground mt-1">
            Quản lý và tự động hóa quy trình
          </p>
        </div>
        <div className="flex items-center gap-2">
          <AiWorkflowDialog />
          <CreateWorkflowDialog />
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : workflows.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16">
          <WorkflowIcon className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-medium">Chưa có workflow</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Tạo workflow đầu tiên để bắt đầu
          </p>
          <div className="mt-6">
            <div className="flex items-center gap-2">
          <AiWorkflowDialog />
          <CreateWorkflowDialog />
        </div>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workflows.map((wf) => (
            <Link key={wf.id} href={`/workflows/${wf.id}`}>
              <Card className="group cursor-pointer transition-all hover:shadow-md hover:border-primary/30">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-900/30">
                        <WorkflowIcon className="h-5 w-5 text-violet-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold group-hover:text-primary transition-colors">
                          {wf.name}
                        </h3>
                        {wf.description && (
                          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                            {wf.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant={wf.isActive ? "success" : "secondary"}>
                      {wf.isActive ? "Active" : "Draft"}
                    </Badge>
                  </div>
                  <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDate(wf.updatedAt)}
                    </span>
                    <span>v{wf.version}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
