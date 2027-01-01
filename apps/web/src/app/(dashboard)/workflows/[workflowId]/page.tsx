"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  Save,
  Play,
  Loader2,
  Trash2,
  Plus,
  AlertTriangle,
  History,
  Pencil,
  Check,
  Braces,
  Power,
  Undo2,
  Redo2,
} from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { ApiError } from "@/lib/api/client";
import {
  getWorkflowApi,
  updateWorkflowApi,
  deleteWorkflowApi,
  type WorkflowDefinition,
  type WorkflowNode,
} from "@/lib/api/workflows";
import {
  createExecutionApi,
  listExecutionsApi,
} from "@/lib/api/executions";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/workflows/status-badge";
import { AiWorkflowDialog } from "@/components/workflows/ai-workflow-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
} from "@/components/ui/dialog";
import { WorkflowCanvas } from "@/components/editor/workflow-canvas";
import { AddNodePanel } from "@/components/editor/add-node-panel";
import { NodeConfigPanel } from "@/components/editor/node-config-panel";
import { ExecutionPanel } from "@/components/editor/execution-panel";

const DEFAULT_CONFIGS: Record<string, () => Record<string, unknown>> = {
  "trigger.manual": () => ({}),
  "trigger.cron": () => ({
    cron: "0 * * * *",
    timezone: "Asia/Ho_Chi_Minh",
  }),
  "trigger.webhook": () => ({
    method: "POST",
  }),
  "http.request": () => ({
    method: "GET",
    url: "https://jsonplaceholder.typicode.com/todos/1",
    headers: {},
    timeoutMs: 10000,
    failOnError: true,
  }),
  "logic.if": () => ({
    left: "",
    operator: "equals",
    right: "",
  }),
  "logic.transform": () => ({
    mappings: { result: "{{trigger}}" },
    keepInput: false,
  }),
  "code.javascript": () => ({
    code: "// input chứa dữ liệu từ node trước\nreturn { processed: true, input };",
    timeoutMs: 2000,
  }),
  "telegram.send": () => ({
    botToken: "mock:test-token",
    chatId: "123456",
    text: "Thông báo từ FlowForge",
    parseMode: "None",
  }),
  "email.send": () => ({
    to: "user@example.com",
    subject: "FlowForge Notification",
    body: "Workflow đã chạy xong.",
  }),
  "ai.run": () => ({
    task: "summarize",
    prompt: "Tóm tắt ngắn gọn nội dung đầu vào",
    categories: [],
    fields: [],
  }),
};

function formatApiError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    const firstDetail = err.details?.[0]?.message;
    return firstDetail ? `${err.message}: ${firstDetail}` : err.message;
  }
  return err instanceof Error ? err.message : fallback;
}

function getGraphWarnings(def: WorkflowDefinition): string[] {
  const warnings: string[] = [];
  const triggers = def.nodes.filter((n) => n.type.startsWith("trigger."));
  if (triggers.length === 0) {
    warnings.push("Thiếu node Trigger");
    return warnings;
  }
  if (triggers.length > 1) {
    warnings.push("Chỉ được có 1 node Trigger");
  }

  const outgoing = new Map<string, string[]>();
  for (const edge of def.edges) {
    const list = outgoing.get(edge.source) ?? [];
    list.push(edge.target);
    outgoing.set(edge.source, list);
  }

  const reachable = new Set<string>([triggers[0].id]);
  const stack = [triggers[0].id];
  while (stack.length > 0) {
    const id = stack.pop()!;
    for (const next of outgoing.get(id) ?? []) {
      if (!reachable.has(next)) {
        reachable.add(next);
        stack.push(next);
      }
    }
  }

  const disconnected = def.nodes.filter((n) => !reachable.has(n.id));
  if (disconnected.length > 0) {
    warnings.push(
      `Chưa nối dây tới Trigger: ${disconnected.map((n) => n.name).join(", ")}`,
    );
  }
  return warnings;
}

export default function WorkflowEditorPage() {
  const params = useParams<{ workflowId: string }>();
  const router = useRouter();
  const workspace = useWorkspaceStore((s) => s.current);
  const queryClient = useQueryClient();

  const [draft, setDraft] = useState<{
    workflowId: string;
    definition: WorkflowDefinition;
  } | null>(null);
  const [past, setPast] = useState<WorkflowDefinition[]>([]);
  const [future, setFuture] = useState<WorkflowDefinition[]>([]);
  const [autosave, setAutosave] = useState(false);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [executionId, setExecutionId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const [renaming, setRenaming] = useState(false);
  const [nameInput, setNameInput] = useState("");

  const [runDialogOpen, setRunDialogOpen] = useState(false);
  const [runInputText, setRunInputText] = useState('{\n  "sample": true\n}');

  const { data: workflow, isLoading } = useQuery({
    queryKey: ["workflow", workspace?.id, params.workflowId],
    queryFn: () => getWorkflowApi(workspace!.id, params.workflowId),
    enabled: !!workspace,
    refetchOnMount: "always",
  });

  const { data: historyData } = useQuery({
    queryKey: ["executions", workspace?.id, params.workflowId],
    queryFn: () =>
      listExecutionsApi(workspace!.id, {
        workflowId: params.workflowId,
        limit: 15,
      }),
    enabled: !!workspace && showHistory,
  });

  const dirty = draft?.workflowId === params.workflowId;
  const currentDef = dirty ? draft.definition : workflow?.definition;

  const selectedNode = useMemo(
    () =>
      currentDef?.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [currentDef, selectedNodeId],
  );

  const graphWarnings = useMemo(
    () => (currentDef ? getGraphWarnings(currentDef) : []),
    [currentDef],
  );

  const handleChange = useCallback(
    (def: WorkflowDefinition) => {
      if (currentDef) {
        setPast((prev) => [...prev.slice(-29), currentDef]);
        setFuture([]);
      }
      setDraft({ workflowId: params.workflowId, definition: def });
    },
    [params.workflowId, currentDef],
  );

  const handleUndo = useCallback(() => {
    if (past.length === 0 || !currentDef) return;
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [currentDef, ...prev]);
    setDraft({ workflowId: params.workflowId, definition: previous });
  }, [past, currentDef, params.workflowId]);

  const handleRedo = useCallback(() => {
    if (future.length === 0 || !currentDef) return;
    const next = future[0];
    setFuture((prev) => prev.slice(1));
    setPast((prev) => [...prev, currentDef]);
    setDraft({ workflowId: params.workflowId, definition: next });
  }, [future, currentDef, params.workflowId]);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  const saveMutation = useMutation({
    mutationFn: (defToSave?: WorkflowDefinition) =>
      updateWorkflowApi(workspace!.id, params.workflowId, {
        version: workflow!.version,
        definition: defToSave ?? currentDef!,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(
        ["workflow", workspace?.id, params.workflowId],
        updated,
      );
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
      setDraft(null);
      if (!autosave) toast.success("Đã lưu workflow");
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        queryClient.invalidateQueries({
          queryKey: ["workflow", workspace?.id, params.workflowId],
        });
      }
      toast.error(formatApiError(err, "Không thể lưu workflow"));
    },
  });

  // Optional Autosave when enabled and graph has no structural warnings
  useEffect(() => {
    if (
      !autosave ||
      !dirty ||
      !currentDef ||
      !workflow ||
      graphWarnings.length > 0 ||
      saveMutation.isPending
    ) {
      return;
    }
    const timer = setTimeout(() => {
      saveMutation.mutate(currentDef);
    }, 1500);
    return () => clearTimeout(timer);
  }, [autosave, dirty, currentDef, workflow, graphWarnings, saveMutation]);

  const toggleActiveMutation = useMutation({
    mutationFn: async () => {
      const nextActive = !workflow!.isActive;
      return updateWorkflowApi(workspace!.id, params.workflowId, {
        version: workflow!.version,
        isActive: nextActive,
        ...(dirty && currentDef ? { definition: currentDef } : {}),
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(
        ["workflow", workspace?.id, params.workflowId],
        updated,
      );
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
      setDraft(null);
      toast.success(
        updated.isActive
          ? "Workflow đã kích hoạt (Active)"
          : "Workflow đã tạm dừng (Draft)",
      );
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể đổi trạng thái"));
    },
  });

  const renameMutation = useMutation({
    mutationFn: (newName: string) =>
      updateWorkflowApi(workspace!.id, params.workflowId, {
        version: workflow!.version,
        name: newName,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(
        ["workflow", workspace?.id, params.workflowId],
        updated,
      );
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
      setRenaming(false);
      toast.success("Đã đổi tên workflow");
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể đổi tên"));
    },
  });

  const runMutation = useMutation({
    mutationFn: async (input?: Record<string, unknown>) => {
      if (dirty && currentDef) {
        await saveMutation.mutateAsync(currentDef);
      }
      return createExecutionApi(workspace!.id, params.workflowId, input);
    },
    onSuccess: (exec) => {
      setSelectedNodeId(null);
      setShowHistory(false);
      setExecutionId(exec.id);
      setRunDialogOpen(false);
      queryClient.invalidateQueries({
        queryKey: ["executions", workspace?.id],
      });
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể chạy workflow"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteWorkflowApi(workspace!.id, params.workflowId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
      router.push("/workflows");
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể xóa workflow"));
    },
  });

  const handleAddNode = useCallback(
    (type: string, name: string) => {
      if (!currentDef) return;
      const defaultConfig = (DEFAULT_CONFIGS[type] ?? (() => ({})))();
      const isTrigger = type.startsWith("trigger.");

      if (isTrigger) {
        const existingTrigger = currentDef.nodes.find((n) =>
          n.type.startsWith("trigger."),
        );
        if (existingTrigger) {
          const updatedNodes = currentDef.nodes.map((n) =>
            n.id === existingTrigger.id
              ? { ...n, type, name, config: defaultConfig }
              : n,
          );
          handleChange({ ...currentDef, nodes: updatedNodes });
          setSelectedNodeId(existingTrigger.id);
          toast.info(`Đã chuyển trigger sang ${name}`);
          return;
        }
      }

      const id = `${type.replaceAll(".", "-")}-${Date.now().toString(36)}`;
      const selected = currentDef.nodes.find((n) => n.id === selectedNodeId);
      const anchor =
        selected ?? currentDef.nodes[currentDef.nodes.length - 1];
      const position = anchor
        ? { x: anchor.position.x + 260, y: anchor.position.y }
        : { x: 250, y: 120 };

      const newNode: WorkflowNode = {
        id,
        type,
        name,
        config: defaultConfig,
        position,
      };

      handleChange({
        nodes: [...currentDef.nodes, newNode],
        edges: currentDef.edges,
      });
      setSelectedNodeId(id);
    },
    [currentDef, selectedNodeId, handleChange],
  );

  const handleUpdateNode = useCallback(
    (updatedNode: WorkflowNode) => {
      if (!currentDef) return;
      handleChange({
        ...currentDef,
        nodes: currentDef.nodes.map((n) =>
          n.id === updatedNode.id ? updatedNode : n,
        ),
      });
    },
    [currentDef, handleChange],
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      if (!currentDef) return;
      if (currentDef.nodes.length <= 1) {
        toast.error("Workflow cần ít nhất 1 node");
        return;
      }
      handleChange({
        nodes: currentDef.nodes.filter((n) => n.id !== nodeId),
        edges: currentDef.edges.filter(
          (e) => e.source !== nodeId && e.target !== nodeId,
        ),
      });
      if (selectedNodeId === nodeId) {
        setSelectedNodeId(null);
      }
    },
    [currentDef, selectedNodeId, handleChange],
  );

  const handleRunWithJson = () => {
    try {
      const parsed = JSON.parse(runInputText);
      if (
        parsed === null ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        toast.error('Input phải là một JSON object (vd: { "key": 1 })');
        return;
      }
      runMutation.mutate(parsed as Record<string, unknown>);
    } catch {
      toast.error("JSON không hợp lệ");
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Skeleton className="h-96 w-96" />
      </div>
    );
  }

  if (!workflow || !currentDef) return null;

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between border-b bg-card px-4 py-2 gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/workflows")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            {renaming ? (
              <form
                className="flex items-center gap-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = nameInput.trim();
                  if (trimmed && trimmed !== workflow.name) {
                    renameMutation.mutate(trimmed);
                  } else {
                    setRenaming(false);
                  }
                }}
              >
                <Input
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="h-7 text-sm w-48"
                  autoFocus
                />
                <Button
                  type="submit"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  disabled={renameMutation.isPending}
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNameInput(workflow.name);
                  setRenaming(true);
                }}
                className="group flex items-center gap-1.5 text-left cursor-pointer"
                title="Đổi tên workflow"
              >
                <h2 className="text-sm font-semibold truncate">
                  {workflow.name}
                </h2>
                <Pencil className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100" />
              </button>
            )}
            <p className="text-xs text-muted-foreground">
              v{workflow.version} · {dirty ? "Chưa lưu" : "Đã lưu"} ·{" "}
              {currentDef.nodes.length} node
            </p>
          </div>
          {graphWarnings.length > 0 && (
            <div className="hidden xl:flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate max-w-xs">{graphWarnings[0]}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            disabled={past.length === 0}
            onClick={handleUndo}
            title="Hoàn tác (Ctrl+Z)"
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Làm lại (Ctrl+Y)"
          >
            <Redo2 className="h-4 w-4" />
          </Button>

          <AiWorkflowDialog
            triggerLabel="AI"
            triggerVariant="ghost"
            onApplyDefinition={(def) => {
              handleChange(def);
              setSelectedNodeId(null);
            }}
          />

          <Button
            variant={autosave ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setAutosave((v) => !v)}
            title="Tự động lưu sau khi chỉnh sửa"
            className="text-xs"
          >
            {autosave ? "Autosave: ON" : "Autosave: OFF"}
          </Button>

          <Button
            variant={workflow.isActive ? "default" : "outline"}
            size="sm"
            disabled={toggleActiveMutation.isPending}
            onClick={() => toggleActiveMutation.mutate()}
            className={
              workflow.isActive
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : ""
            }
            title="Bật/tắt kích hoạt tự động (Schedule / Webhook)"
          >
            <Power className="mr-1.5 h-3.5 w-3.5" />
            {workflow.isActive ? "Active" : "Draft"}
          </Button>

          {selectedNode && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedNodeId(null)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Thêm node
            </Button>
          )}

          <Button
            variant={showHistory ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setShowHistory((v) => !v)}
            title="Lịch sử chạy của workflow này"
          >
            <History className="mr-1.5 h-4 w-4" />
            Lịch sử
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={!dirty || saveMutation.isPending}
            onClick={() => saveMutation.mutate(currentDef)}
          >
            {saveMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Lưu
          </Button>

          <div className="flex items-center">
            <Button
              size="sm"
              className="rounded-r-none"
              disabled={runMutation.isPending || saveMutation.isPending}
              onClick={() => runMutation.mutate(undefined)}
            >
              {runMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Play className="mr-2 h-4 w-4" />
              )}
              Chạy
            </Button>
            <Button
              size="sm"
              className="rounded-l-none border-l border-primary-foreground/20 px-2"
              disabled={runMutation.isPending || saveMutation.isPending}
              onClick={() => setRunDialogOpen(true)}
              title="Chạy kèm dữ liệu Input JSON"
            >
              <Braces className="h-3.5 w-3.5" />
            </Button>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={() => {
              if (confirm("Xóa workflow này?")) deleteMutation.mutate();
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Canvas + Panels */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 min-w-0">
          <WorkflowCanvas
            key={workflow.id}
            definition={currentDef}
            selectedNodeId={selectedNodeId}
            onChange={handleChange}
            onNodeSelect={setSelectedNodeId}
          />
        </div>
        {selectedNode ? (
          <NodeConfigPanel
            key={selectedNode.id}
            node={selectedNode}
            workflowId={workflow.id}
            onUpdate={handleUpdateNode}
            onDelete={handleDeleteNode}
            onClose={() => setSelectedNodeId(null)}
          />
        ) : (
          <AddNodePanel onAdd={handleAddNode} />
        )}

        {showHistory && (
          <div className="w-72 border-l bg-card flex flex-col h-full">
            <div className="flex items-center justify-between border-b p-3">
              <h3 className="text-sm font-semibold">Lịch sử chạy</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowHistory(false)}
              >
                ✕
              </Button>
            </div>
            <div className="flex-1 overflow-auto p-2 space-y-1.5">
              {(historyData?.items ?? []).length === 0 ? (
                <p className="text-xs text-muted-foreground p-4 text-center">
                  Chưa có lần chạy nào
                </p>
              ) : (
                (historyData?.items ?? []).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setExecutionId(item.id)}
                    className={`w-full rounded-lg border p-2.5 text-left hover:bg-accent/50 transition-colors cursor-pointer ${
                      executionId === item.id ? "border-primary bg-accent/40" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="text-[10px]">
                        {item.trigger}
                      </Badge>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {formatDate(item.queuedAt)}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {executionId && (
          <ExecutionPanel
            executionId={executionId}
            onClose={() => setExecutionId(null)}
          />
        )}
      </div>

      {/* Custom Input JSON Dialog */}
      <Dialog open={runDialogOpen} onOpenChange={setRunDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chạy workflow với Input JSON</DialogTitle>
            <DialogDescription>
              Dữ liệu này được truyền vào node Trigger và có thể truy cập qua{" "}
              <code>{"{{trigger.tenTruong}}"}</code>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="run-json-input">Input JSON</Label>
            <textarea
              id="run-json-input"
              rows={7}
              value={runInputText}
              onChange={(e) => setRunInputText(e.target.value)}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-xs font-mono shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRunDialogOpen(false)}>
              Hủy
            </Button>
            <Button
              disabled={runMutation.isPending}
              onClick={handleRunWithJson}
            >
              {runMutation.isPending ? "Đang chạy..." : "Chạy ngay"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
