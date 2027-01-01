"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Workflow,
  Play,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  BarChart3,
} from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { listWorkflowsApi } from "@/lib/api/workflows";
import { listExecutionsApi } from "@/lib/api/executions";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/workflows/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const workspace = useWorkspaceStore((s) => s.current);

  const { data: workflowsData, isLoading: loadingWf } = useQuery({
    queryKey: ["workflows", workspace?.id],
    queryFn: () => listWorkflowsApi(workspace!.id),
    enabled: !!workspace,
  });

  const { data: execData, isLoading: loadingExec } = useQuery({
    queryKey: ["executions", workspace?.id, "dashboard"],
    queryFn: () => listExecutionsApi(workspace!.id, { limit: 50 }),
    enabled: !!workspace,
  });

  const workflows = workflowsData?.items ?? [];
  const executions = useMemo(() => execData?.items ?? [], [execData]);
  const active = workflows.filter((w) => w.isActive).length;
  const successRuns = executions.filter((e) => e.status === "SUCCESS").length;
  const failedRuns = executions.filter((e) => e.status === "FAILED").length;
  const isLoading = loadingWf || loadingExec;

  // Build 7-day execution chart buckets
  const chartDays = useMemo(() => {
    const days: Array<{
      key: string;
      label: string;
      success: number;
      failed: number;
      other: number;
    }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = `${d.getDate()}/${d.getMonth() + 1}`;
      days.push({ key, label, success: 0, failed: 0, other: 0 });
    }
    const byKey = new Map(days.map((d) => [d.key, d]));
    for (const ex of executions) {
      const bucket = byKey.get(ex.queuedAt.slice(0, 10));
      if (!bucket) continue;
      if (ex.status === "SUCCESS") bucket.success += 1;
      else if (ex.status === "FAILED") bucket.failed += 1;
      else bucket.other += 1;
    }
    return days;
  }, [executions]);

  const maxDayTotal = Math.max(
    1,
    ...chartDays.map((d) => d.success + d.failed + d.other),
  );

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
      title: "Chạy thành công",
      value: successRuns,
      icon: CheckCircle2,
      color: "text-blue-600",
      bg: "bg-blue-100 dark:bg-blue-900/30",
    },
    {
      title: "Lỗi",
      value: failedRuns,
      icon: XCircle,
      color: "text-red-600",
      bg: "bg-red-100 dark:bg-red-900/30",
    },
  ];

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Tổng quan về workspace{" "}
            <span className="font-medium text-foreground">
              {workspace?.name ?? "—"}
            </span>
          </p>
        </div>
        <Link
          href="/workflows"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          Quản lý workflows
          <ArrowRight className="h-4 w-4" />
        </Link>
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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 7-day Run Statistics Chart */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Thống kê lượt chạy (7 ngày)
            </CardTitle>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Success
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-red-500" />
                Failed
              </span>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-44" />
            ) : (
              <div className="flex items-end justify-between gap-3 h-44 pt-4">
                {chartDays.map((day) => {
                  const total = day.success + day.failed + day.other;
                  const successH = Math.round((day.success / maxDayTotal) * 120);
                  const failedH = Math.round((day.failed / maxDayTotal) * 120);
                  const otherH = Math.round((day.other / maxDayTotal) * 120);

                  return (
                    <div
                      key={day.key}
                      className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full"
                      title={`${day.label}: ${day.success} thành công, ${day.failed} lỗi`}
                    >
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {total > 0 ? total : ""}
                      </span>
                      <div className="w-full max-w-[36px] flex flex-col justify-end rounded-t-md overflow-hidden bg-muted/40 min-h-[4px]">
                        {otherH > 0 && (
                          <div
                            style={{ height: `${otherH}px` }}
                            className="w-full bg-amber-400"
                          />
                        )}
                        {failedH > 0 && (
                          <div
                            style={{ height: `${failedH}px` }}
                            className="w-full bg-red-500"
                          />
                        )}
                        {successH > 0 && (
                          <div
                            style={{ height: `${successH}px` }}
                            className="w-full bg-emerald-500"
                          />
                        )}
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Executions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Lần chạy gần đây</CardTitle>
            <Link
              href="/executions"
              className="text-xs font-medium text-primary hover:underline"
            >
              Xem tất cả
            </Link>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            ) : executions.length === 0 ? (
              <p className="text-sm text-muted-foreground py-12 text-center">
                Chưa có lượt chạy nào trong workspace này.
              </p>
            ) : (
              <div className="divide-y">
                {executions.slice(0, 5).map((exec) => (
                  <Link
                    key={exec.id}
                    href={`/workflows/${exec.workflowId}`}
                    className="flex items-center justify-between py-2.5 hover:bg-muted/40 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium truncate">
                          {exec.workflowName ?? exec.workflowId}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {exec.trigger}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Clock className="h-3 w-3" />
                        {formatDate(exec.queuedAt)}
                      </p>
                    </div>
                    <StatusBadge status={exec.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
