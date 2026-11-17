"use client";

import { useCallback, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Save,
  Play,
  Loader2,
  Trash2,
} from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import {
  getWorkflowApi,
  updateWorkflowApi,
  deleteWorkflowApi,
  type WorkflowDefinition,
} from "@/lib/api/workflows";
import { createExecutionApi } from "@/lib/api/executions";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkflowCanvas } from "@/components/editor/workflow-canvas";
import { AddNodePanel } from "@/components/editor/add-node-panel";
import { ExecutionPanel } from "@/components/editor/execution-panel";

export default function WorkflowEditorPage() {
  const params = useParams<{ workflowId: string }>();
  const router = useRouter();
  const workspace = useWorkspaceStore((s) => s.current);
  const queryClient = useQueryClient();

  const [localDef, setLocalDef] = useState<WorkflowDefinition | null>(null);
  const [executionId, setExecutionId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const { data: workflow, isLoading } = useQuery({
    queryKey: ["workflow", params.workflowId],
    queryFn: () => getWorkflowApi(workspace!.id, params.workflowId),
    enabled: !!workspace,
  });

  const currentDef = localDef ?? workflow?.definition;

  const handleChange = useCallback(
    (def: WorkflowDefinition) => {
      setLocalDef(def);
      setDirty(true);
    },
    [],
  );

  const saveMutation = useMutation({
    mutationFn: () =>
      updateWorkflowApi(workspace!.id, params.workflowId, {
        version: workflow!.version,
        definition: localDef!,
      }),
    onSuccess: () => {
      setDirty(false);
      queryClient.invalidateQueries({
        queryKey: ["workflow", params.workflowId],
      });
    },
  });

  const runMutation = useMutation({
    mutationFn: () =>
      createExecutionApi(workspace!.id, params.workflowId),
    onSuccess: (exec) => {
      setExecutionId(exec.id);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteWorkflowApi(workspace!.id, params.workflowId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
      router.push("/workflows");
    },
  });

  const handleAddNode = useCallback(
    (type: string, name: string) => {
      if (!currentDef) return;
      const id = `${type.replace(".", "-")}-${Date.now()}`;
      const maxY = Math.max(0, ...currentDef.nodes.map((n) => n.position.y));
      const newNode = {
        id,
        type,
        name,
        config: {},
        position: { x: 400, y: maxY + 120 },
      };
      const newDef = { ...currentDef, nodes: [...currentDef.nodes, newNode] };
      setLocalDef(newDef);
      setDirty(true);
    },
    [currentDef],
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
      <div className="flex items-center justify-between border-b bg-card px-4 py-2">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/workflows")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-sm font-semibold">{workflow.name}</h2>
            <p className="text-xs text-muted-foreground">
              v{workflow.version} · {dirty ? "Chưa lưu" : "Đã lưu"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!dirty || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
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
            disabled={runMutation.isPending}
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
        <div className="flex-1">
          <WorkflowCanvas definition={currentDef} onChange={handleChange} />
        </div>
        <AddNodePanel onAdd={handleAddNode} />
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
