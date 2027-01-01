"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { KeyRound, Plus, Trash2, ShieldCheck } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import {
  createCredentialApi,
  deleteCredentialApi,
  listCredentialsApi,
  type CredentialType,
} from "@/lib/api/credentials";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const TYPE_LABELS: Record<string, string> = {
  http_bearer: "HTTP Bearer Token",
  telegram_bot: "Telegram Bot Token",
  smtp_resend: "Email / Resend Key",
  llm_api: "AI / LLM API Key",
  custom: "Khác (Custom Secret)",
};

export default function CredentialsPage() {
  const workspace = useWorkspaceStore((s) => s.current);
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<CredentialType>("http_bearer");
  const [secret, setSecret] = useState("");

  const { data: credentials = [], isLoading } = useQuery({
    queryKey: ["credentials", workspace?.id],
    queryFn: () => listCredentialsApi(workspace!.id),
    enabled: !!workspace,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createCredentialApi(workspace!.id, { name, type, secret }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["credentials", workspace?.id],
      });
      setOpen(false);
      setName("");
      setSecret("");
      toast.success("Đã mã hóa và lưu credential");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Không thể tạo credential",
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCredentialApi(workspace!.id, id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["credentials", workspace?.id],
      });
      toast.success("Đã xóa credential");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Không thể xóa credential",
      );
    },
  });

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Credentials</h1>
          <p className="text-muted-foreground mt-1">
            Lưu trữ khóa bí mật được mã hóa AES-256-GCM (chỉ ghi, API không bao
            giờ trả lại secret).
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Thêm Credential
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Thêm Credential mới</DialogTitle>
              <DialogDescription>
                Giá trị bí mật được mã hóa bằng AES-256-GCM trước khi lưu vào
                PostgreSQL.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="space-y-4 py-2"
            >
              <div className="space-y-1.5">
                <Label htmlFor="cred-name">Tên gợi nhớ</Label>
                <Input
                  id="cred-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="vd: Production Telegram Bot"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cred-type">Loại</Label>
                <select
                  id="cred-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as CredentialType)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                >
                  {Object.entries(TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cred-secret">Giá trị bí mật (Secret)</Label>
                <Input
                  id="cred-secret"
                  type="password"
                  required
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder="Nhập token hoặc API key..."
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Đang lưu..." : "Mã hóa & Lưu"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
        </div>
      ) : credentials.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16">
          <KeyRound className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-medium">Chưa có credential nào</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Thêm API key hoặc token để quản lý bảo mật trong workspace
          </p>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {credentials.map((cred) => (
            <Card key={cred.id}>
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">
                      {cred.name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant="secondary" className="text-[10px]">
                        {TYPE_LABELS[cred.type] ?? cred.type}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">
                        {formatDate(cred.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive shrink-0"
                  onClick={() => {
                    if (confirm(`Xóa credential "${cred.name}"?`)) {
                      deleteMutation.mutate(cred.id);
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
