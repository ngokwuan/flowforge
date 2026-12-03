import { Badge } from "@/components/ui/badge";
import type { ExecutionStatus } from "@/lib/api/executions";

const statusConfig: Record<
  ExecutionStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "success" | "warning" | "outline" }
> = {
  QUEUED: { label: "Đang chờ", variant: "secondary" },
  RUNNING: { label: "Đang chạy", variant: "warning" },
  SUCCESS: { label: "Thành công", variant: "success" },
  FAILED: { label: "Thất bại", variant: "destructive" },
  CANCELLED: { label: "Đã hủy", variant: "outline" },
};

export function StatusBadge({ status }: { status: ExecutionStatus }) {
  const config = statusConfig[status] ?? {
    label: status,
    variant: "outline" as const,
  };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
