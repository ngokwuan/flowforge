"use client";

import { useCallback, useMemo, useEffect, useRef } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Edge,
  type Node,
  type OnConnect,
  type Connection,
  BackgroundVariant,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type {
  WorkflowDefinition,
  WorkflowNode,
  WorkflowEdge,
} from "@/lib/api/workflows";
import { CustomNode } from "./custom-node";
import { CustomEdge } from "./custom-edge";

interface WorkflowCanvasProps {
  definition: WorkflowDefinition;
  selectedNodeId?: string | null;
  onChange: (definition: WorkflowDefinition) => void;
  onNodeSelect?: (nodeId: string | null) => void;
  readOnly?: boolean;
}

function toFlowNodes(
  nodes: WorkflowNode[],
  selectedNodeId?: string | null,
): Node[] {
  return nodes.map((n) => ({
    id: n.id,
    type: "custom",
    position: n.position,
    selected: n.id === selectedNodeId,
    data: { label: n.name, nodeType: n.type, config: n.config },
  }));
}

function toFlowEdges(edges: WorkflowEdge[]): Edge[] {
  return edges.map((e) => ({
    id: e.id,
    type: "custom",
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle,
    animated: true,
    deletable: true,
    selectable: true,
    style: { strokeWidth: 2, stroke: "#a78bfa" },
  }));
}

function fromFlowNodes(nodes: Node[]): WorkflowNode[] {
  return nodes.map((n) => ({
    id: n.id,
    type: (n.data as Record<string, unknown>).nodeType as string,
    name: (n.data as Record<string, unknown>).label as string,
    config:
      ((n.data as Record<string, unknown>).config as Record<string, unknown>) ??
      {},
    position: n.position,
  }));
}

function fromFlowEdges(edges: Edge[]): WorkflowEdge[] {
  return edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle ?? undefined,
  }));
}

function serializeDef(def: WorkflowDefinition): string {
  return JSON.stringify({ nodes: def.nodes, edges: def.edges });
}

export function WorkflowCanvas({
  definition,
  selectedNodeId = null,
  onChange,
  onNodeSelect,
  readOnly = false,
}: WorkflowCanvasProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState(
    toFlowNodes(definition.nodes, selectedNodeId),
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    toFlowEdges(definition.edges),
  );

  const prevDefRef = useRef<string>(serializeDef(definition));

  // Sync external definition updates (load from API, Add Node, Config Panel edits)
  useEffect(() => {
    const json = serializeDef(definition);
    if (prevDefRef.current === json) return;
    prevDefRef.current = json;
    setNodes(toFlowNodes(definition.nodes, selectedNodeId));
    setEdges(toFlowEdges(definition.edges));
  }, [definition, selectedNodeId, setNodes, setEdges]);

  // Sync selection highlight when selectedNodeId changes externally (e.g. after adding a node)
  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => {
        const shouldBeSelected = n.id === selectedNodeId;
        return Boolean(n.selected) === shouldBeSelected
          ? n
          : { ...n, selected: shouldBeSelected };
      }),
    );
  }, [selectedNodeId, setNodes]);

  const nodeTypes = useMemo(() => ({ custom: CustomNode }), []);
  const edgeTypes = useMemo(() => ({ custom: CustomEdge }), []);

  const emitChange = useCallback(
    (nextNodes: Node[], nextEdges: Edge[]) => {
      const nextDef: WorkflowDefinition = {
        nodes: fromFlowNodes(nextNodes),
        edges: fromFlowEdges(nextEdges),
      };
      prevDefRef.current = serializeDef(nextDef);
      queueMicrotask(() => {
        onChange(nextDef);
      });
    },
    [onChange],
  );

  // Chỉ gọi onChange khi người dùng dừng kéo node
  const onNodeDragStop = useCallback(() => {
    setNodes((currentNodes) => {
      setEdges((currentEdges) => {
        emitChange(currentNodes, currentEdges);
        return currentEdges;
      });
      return currentNodes;
    });
  }, [emitChange, setNodes, setEdges]);

  // Khi xóa node
  const onNodesDelete = useCallback(
    (deleted: Node[]) => {
      const deletedIds = new Set(deleted.map((n) => n.id));
      setNodes((currentNodes) => {
        const remainingNodes = currentNodes.filter(
          (n) => !deletedIds.has(n.id),
        );
        setEdges((currentEdges) => {
          const remainingEdges = currentEdges.filter(
            (e) => !deletedIds.has(e.source) && !deletedIds.has(e.target),
          );
          emitChange(remainingNodes, remainingEdges);
          return remainingEdges;
        });
        return remainingNodes;
      });
      if (selectedNodeId && deletedIds.has(selectedNodeId)) {
        queueMicrotask(() => {
          onNodeSelect?.(null);
        });
      }
    },
    [emitChange, onNodeSelect, selectedNodeId, setNodes, setEdges],
  );

  // Khi xóa edge
  const onEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      const deletedIds = new Set(deleted.map((e) => e.id));
      setNodes((currentNodes) => {
        setEdges((currentEdges) => {
          const remainingEdges = currentEdges.filter(
            (e) => !deletedIds.has(e.id),
          );
          emitChange(currentNodes, remainingEdges);
          return remainingEdges;
        });
        return currentNodes;
      });
    },
    [emitChange, setNodes, setEdges],
  );

  // Khi kéo nối dây mới
  const onConnect: OnConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) => {
        const shortId = `e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
        const newEdges = addEdge(
          {
            ...params,
            id: shortId,
            type: "custom",
            animated: true,
            deletable: true,
            selectable: true,
            style: { strokeWidth: 2, stroke: "#a78bfa" },
          },
          eds,
        );
        setNodes((currentNodes) => {
          emitChange(currentNodes, newEdges);
          return currentNodes;
        });
        return newEdges;
      });
    },
    [emitChange, setEdges, setNodes],
  );

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={readOnly ? undefined : onNodesChange}
        onEdgesChange={readOnly ? undefined : onEdgesChange}
        onNodeDragStop={readOnly ? undefined : onNodeDragStop}
        onNodesDelete={readOnly ? undefined : onNodesDelete}
        onEdgesDelete={readOnly ? undefined : onEdgesDelete}
        onConnect={readOnly ? undefined : onConnect}
        onNodeClick={
          readOnly
            ? undefined
            : (_, node) => {
                onNodeSelect?.(node.id);
              }
        }
        onEdgeClick={
          readOnly
            ? undefined
            : () => {
                onNodeSelect?.(null);
              }
        }
        onPaneClick={
          readOnly
            ? undefined
            : () => {
                onNodeSelect?.(null);
              }
        }
        deleteKeyCode={readOnly ? null : ["Backspace", "Delete"]}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        proOptions={{ hideAttribution: true }}
        className="bg-dot-pattern"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="var(--border)"
        />
        <Controls className="!rounded-lg !border !shadow-lg" />
        <MiniMap
          className="!rounded-lg !border !shadow-lg"
          nodeStrokeColor="#a78bfa"
          nodeColor="#ede9fe"
          maskColor="rgba(0,0,0,0.08)"
        />
      </ReactFlow>
    </div>
  );
}
