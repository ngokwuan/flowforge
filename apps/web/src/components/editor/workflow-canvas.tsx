"use client";

import { useCallback, useMemo, useEffect } from "react";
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

interface WorkflowCanvasProps {
  definition: WorkflowDefinition;
  onChange: (definition: WorkflowDefinition) => void;
  readOnly?: boolean;
}

function toFlowNodes(nodes: WorkflowNode[]): Node[] {
  return nodes.map((n) => ({
    id: n.id,
    type: "custom",
    position: n.position,
    data: { label: n.name, nodeType: n.type, config: n.config },
  }));
}

function toFlowEdges(edges: WorkflowEdge[]): Edge[] {
  return edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle,
    animated: true,
    style: { strokeWidth: 2, stroke: "#a78bfa" },
  }));
}

function fromFlowNodes(nodes: Node[]): WorkflowNode[] {
  return nodes.map((n) => ({
    id: n.id,
    type: (n.data as Record<string, unknown>).nodeType as string,
    name: (n.data as Record<string, unknown>).label as string,
    config: ((n.data as Record<string, unknown>).config as Record<string, unknown>) ?? {},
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

export function WorkflowCanvas({
  definition,
  onChange,
  readOnly = false,
}: WorkflowCanvasProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState(
    toFlowNodes(definition.nodes),
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    toFlowEdges(definition.edges),
  );

  // Sync external definition updates (e.g. from Add Node panel)
  useEffect(() => {
    setNodes(toFlowNodes(definition.nodes));
    setEdges(toFlowEdges(definition.edges));
  }, [definition, setNodes, setEdges]);

  const nodeTypes = useMemo(() => ({ custom: CustomNode }), []);

  // Chỉ gọi onChange khi người dùng dừng kéo node
  const onNodeDragStop = useCallback(() => {
    setNodes((currentNodes) => {
      setEdges((currentEdges) => {
        queueMicrotask(() => {
          onChange({
            nodes: fromFlowNodes(currentNodes),
            edges: fromFlowEdges(currentEdges),
          });
        });
        return currentEdges;
      });
      return currentNodes;
    });
  }, [onChange, setNodes, setEdges]);

  // Khi xóa node hoặc edge
  const onNodesDelete = useCallback(() => {
    setNodes((currentNodes) => {
      setEdges((currentEdges) => {
        queueMicrotask(() => {
          onChange({
            nodes: fromFlowNodes(currentNodes),
            edges: fromFlowEdges(currentEdges),
          });
        });
        return currentEdges;
      });
      return currentNodes;
    });
  }, [onChange, setNodes, setEdges]);

  const onEdgesDelete = useCallback(() => {
    setNodes((currentNodes) => {
      setEdges((currentEdges) => {
        queueMicrotask(() => {
          onChange({
            nodes: fromFlowNodes(currentNodes),
            edges: fromFlowEdges(currentEdges),
          });
        });
        return currentEdges;
      });
      return currentNodes;
    });
  }, [onChange, setNodes, setEdges]);

  // Khi kéo nối dây mới
  const onConnect: OnConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) => {
        const newEdges = addEdge(
          {
            ...params,
            id: `e-${params.source}-${params.target}-${Date.now()}`,
            animated: true,
            style: { strokeWidth: 2, stroke: "#a78bfa" },
          },
          eds,
        );
        setNodes((currentNodes) => {
          queueMicrotask(() => {
            onChange({
              nodes: fromFlowNodes(currentNodes),
              edges: fromFlowEdges(newEdges),
            });
          });
          return currentNodes;
        });
        return newEdges;
      });
    },
    [setEdges, setNodes, onChange],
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
        nodeTypes={nodeTypes}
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
