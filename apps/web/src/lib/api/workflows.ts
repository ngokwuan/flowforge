import { api } from "./client";

export interface WorkflowNode {
  id: string;
  type: string;
  name: string;
  config: Record<string, unknown>;
  position: { x: number; y: number };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
}

export interface WorkflowDefinition {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface Workflow {
  id: string;
  name: string;
  description: string | null;
  definition: WorkflowDefinition;
  version: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowListItem {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  version: number;
  updatedAt: string;
}

export interface ListWorkflowsResponse {
  items: WorkflowListItem[];
  nextCursor: string | null;
}

export async function listWorkflowsApi(
  workspaceId: string,
  cursor?: string,
  limit = 20,
) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set("cursor", cursor);
  return api<ListWorkflowsResponse>(
    `/workspaces/${workspaceId}/workflows?${params}`,
  );
}

export async function getWorkflowApi(workspaceId: string, workflowId: string) {
  return api<Workflow>(`/workspaces/${workspaceId}/workflows/${workflowId}`);
}

export async function createWorkflowApi(
  workspaceId: string,
  body: { name: string; description?: string; definition: WorkflowDefinition },
) {
  return api<Workflow>(`/workspaces/${workspaceId}/workflows`, {
    method: "POST",
    body,
  });
}

export async function updateWorkflowApi(
  workspaceId: string,
  workflowId: string,
  body: {
    version: number;
    name?: string;
    description?: string | null;
    definition?: WorkflowDefinition;
    isActive?: boolean;
  },
) {
  return api<Workflow>(`/workspaces/${workspaceId}/workflows/${workflowId}`, {
    method: "PATCH",
    body,
  });
}

export async function deleteWorkflowApi(
  workspaceId: string,
  workflowId: string,
) {
  return api(`/workspaces/${workspaceId}/workflows/${workflowId}`, {
    method: "DELETE",
  });
}
