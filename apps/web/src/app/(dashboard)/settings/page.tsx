"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Users, Building2, UserPlus, Check } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import {
  addWorkspaceMemberApi,
  listWorkspaceMembersApi,
  updateWorkspaceApi,
} from "@/lib/api/workspaces";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SettingsPage() {
  const workspace = useWorkspaceStore((s) => s.current);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const setCurrent = useWorkspaceStore((s) => s.setCurrent);
  const queryClient = useQueryClient();

  const [wsName, setWsName] = useState(workspace?.name ?? "");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"EDITOR" | "VIEWER">("EDITOR");

  const { data: members = [] } = useQuery({
    queryKey: ["workspace-members", workspace?.id],
    queryFn: () => listWorkspaceMembersApi(workspace!.id),
    enabled: !!workspace,
  });

  const renameMutation = useMutation({
    mutationFn: () => updateWorkspaceApi(workspace!.id, wsName.trim()),
    onSuccess: (updated) => {
      setCurrent(updated);
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      toast.success("Đã cập nhật tên workspace");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Không thể đổi tên workspace",
      );
    },
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      addWorkspaceMemberApi(workspace!.id, {
        email: inviteEmail.trim(),
        role: inviteRole,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["workspace-members", workspace?.id],
      });
      setInviteEmail("");
      toast.success("Đã thêm thành viên vào workspace");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Không thể thêm thành viên",
      );
    },
  });

  if (!workspace) return null;

  const isOwner = workspace.role === "OWNER";

  return (
    <div className="p-8 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Workspace Settings</h1>
        <p className="text-muted-foreground mt-1">
          Quản lý workspace hiện tại, chuyển đổi workspace và phân quyền thành
          viên.
        </p>
      </div>

      {/* Workspace Switcher */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Danh sách Workspaces
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {workspaces.map((ws) => {
              const active = ws.id === workspace.id;
              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    setCurrent(ws);
                    setWsName(ws.name);
                  }}
                  className={`flex items-center justify-between rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-primary bg-primary/5"
                      : "hover:bg-accent"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{ws.name}</p>
                    <p className="text-xs text-muted-foreground font-mono">
                      /{ws.slug} · {ws.role}
                    </p>
                  </div>
                  {active && <Check className="h-4 w-4 text-primary shrink-0" />}
                </button>
              );
            })}
          </div>

          {isOwner && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                renameMutation.mutate();
              }}
              className="flex items-end gap-2 pt-2 border-t"
            >
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="ws-rename">Đổi tên workspace hiện tại</Label>
                <Input
                  id="ws-rename"
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  placeholder={workspace.name}
                />
              </div>
              <Button
                type="submit"
                disabled={!wsName.trim() || renameMutation.isPending}
              >
                {renameMutation.isPending ? "Đang lưu..." : "Lưu tên"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Members & RBAC */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" />
            Thành viên ({members.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isOwner && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                inviteMutation.mutate();
              }}
              className="flex flex-wrap items-end gap-2 pb-4 border-b"
            >
              <div className="flex-1 min-w-[200px] space-y-1.5">
                <Label htmlFor="member-email">Email thành viên đã đăng ký</Label>
                <Input
                  id="member-email"
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="member@example.com"
                />
              </div>
              <div className="w-36 space-y-1.5">
                <Label htmlFor="member-role">Quyền</Label>
                <select
                  id="member-role"
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as "EDITOR" | "VIEWER")
                  }
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                >
                  <option value="EDITOR">EDITOR</option>
                  <option value="VIEWER">VIEWER</option>
                </select>
              </div>
              <Button type="submit" disabled={inviteMutation.isPending}>
                <UserPlus className="mr-1.5 h-4 w-4" />
                Thêm thành viên
              </Button>
            </form>
          )}

          <div className="divide-y">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between py-2.5 gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{m.user.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {m.user.email} · tham gia {formatDate(m.createdAt)}
                  </p>
                </div>
                <Badge
                  variant={m.role === "OWNER" ? "default" : "secondary"}
                  className="text-[11px]"
                >
                  {m.role}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
