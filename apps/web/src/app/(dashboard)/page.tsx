"use client";

import { useQuery } from "@tanstack/react-query";
import { Workflow, Play, CheckCircle2, AlertCircle } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { listWorkflowsApi } from "@/lib/api/workflows";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const workspace = useWorkspaceStore((s) => s.current);

  const { data, isLoading } = useQuery({
    queryKey: ["workflows", workspace?.id],
    queryFn: () => listWorkflowsApi(workspace!.id),
    enabled: !!workspace,
  });

  const workflows = data?.items ?? [];
  const active = workflows.filter((w) => w.isActive).length;

  const stats = [
    {
      title: "Tổng workflows",
      value: workflows.length,
      icon: Workflow,
      color: "text-violet-600",
      bg: "bg-violet-100 dark:bg-violet-900/30",
    },
    {
      title: "Đang hoạt động",
      value: active,
      icon: Play,
      color: "text-emerald-600",
      bg: "bg-emerald-100 dark:bg-emerald-900/30",
    },
    {
      title: "Tạm dừng",
      value: workflows.length - active,
      icon: AlertCircle,
      color: "text-amber-600",
      bg: "bg-amber-100 dark:bg-amber-900/30",
    },
    {
      title: "Workspace",
      value: workspace?.name ?? "—",
      icon: CheckCircle2,
      color: "text-blue-600",
      bg: "bg-blue-100 dark:bg-blue-900/30",
    },
  ];

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Tổng quan về workspace của bạn
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) =>
          isLoading ? (
            <Skeleton key={stat.title} className="h-32 rounded-xl" />
          ) : (
            <Card key={stat.title} className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`rounded-lg p-2 ${stat.bg}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          ),
        )}
      </div>
    </div>
  );
}
