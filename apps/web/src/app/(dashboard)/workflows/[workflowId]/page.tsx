"use client";

import { useCallback, useMemo, useState } from "react";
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
import { createExecutionApi } from "@/lib/api/executions";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
  "code.javascript": () => ({
    code: "// input chứa dữ liệu từ node trước\nreturn { processed: true, input };",
    timeoutMs: 2000,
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
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [executionId, setExecutionId] = useState<string | null>(null);

  const { data: workflow, isLoading } = useQuery({
    queryKey: ["workflow", workspace?.id, params.workflowId],
    queryFn: () => getWorkflowApi(workspace!.id, params.workflowId),
    enabled: !!workspace,
    refetchOnMount: "always",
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
      setDraft({ workflowId: params.workflowId, definition: def });
    },
    [params.workflowId],
  );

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
      toast.success("Đã lưu workflow");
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

  const runMutation = useMutation({
    mutationFn: async () => {
      if (dirty && currentDef) {
        await saveMutation.mutateAsync(currentDef);
      }
      return createExecutionApi(workspace!.id, params.workflowId);
    },
    onSuccess: (exec) => {
      setSelectedNodeId(null);
      setExecutionId(exec.id);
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

      // Workflow chỉ hỗ trợ 1 trigger: nếu đã có trigger thì chuyển đổi nó tại chỗ để giữ nguyên dây nối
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

      const id = `${type.replaceAll(".", "-")}-${Date.now()}`;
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
      <div className="flex items-center justify-between border-b bg-card px-4 py-2 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/workflows")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold truncate">{workflow.name}</h2>
            <p className="text-xs text-muted-foreground">
              v{workflow.version} · {dirty ? "Chưa lưu" : "Đã lưu"} ·{" "}
              {currentDef.nodes.length} node
            </p>
          </div>
          {graphWarnings.length > 0 && (
            <div className="hidden md:flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate max-w-xs">{graphWarnings[0]}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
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
          <Button
            size="sm"
            disabled={runMutation.isPending || saveMutation.isPending}
            onClick={() => runMutation.mutate()}
          >
            {runMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Play className="mr-2 h-4 w-4" />
            )}
            Chạy
          </Button>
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
            onUpdate={handleUpdateNode}
            onDelete={handleDeleteNode}
            onClose={() => setSelectedNodeId(null)}
          />
        ) : (
          <AddNodePanel onAdd={handleAddNode} />
        )}
        {executionId && (
          <ExecutionPanel
            executionId={executionId}
            onClose={() => setExecutionId(null)}
          />
        )}
      </div>
    </div>
  );
}
