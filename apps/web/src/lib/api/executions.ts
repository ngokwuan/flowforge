import { api } from "./client";

export type ExecutionStatus =
  | "QUEUED"
  | "RUNNING"
  | "SUCCESS"
  | "FAILED"
  | "CANCELLED";

export type StepStatus =
  | "PENDING"
  | "RUNNING"
  | "SUCCESS"
  | "FAILED"
  | "SKIPPED";

export interface ExecutionStep {
  nodeId: string;
  nodeType: string;
  status: StepStatus;
  attempt: number;
  input: unknown | null;
  output: unknown | null;
  error: string | null;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface Execution {
  id: string;
  workflowId: string;
  workflowName?: string;
  workflowVersion: number;
  status: ExecutionStatus;
  trigger: string;
  input: Record<string, unknown> | null;
  error: string | null;
  queuedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  steps: ExecutionStep[];
}

export interface ExecutionSummary {
  id: string;
  workflowId: string;
  workflowName?: string;
  workflowVersion: number;
  status: ExecutionStatus;
  trigger: string;
  error?: string | null;
  queuedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface ListExecutionsResponse {
  items: ExecutionSummary[];
  nextCursor: string | null;
}

export async function listExecutionsApi(
  workspaceId: string,
  options?: { workflowId?: string; cursor?: string; limit?: number },
) {
  const params = new URLSearchParams({
    limit: String(options?.limit ?? 20),
  });
  if (options?.workflowId) params.set("workflowId", options.workflowId);
  if (options?.cursor) params.set("cursor", options.cursor);
  return api<ListExecutionsResponse>(
    `/workspaces/${workspaceId}/executions?${params}`,
  );
}

export async function createExecutionApi(
  workspaceId: string,
  workflowId: string,
  input?: Record<string, unknown>,
) {
  return api<ExecutionSummary>(
    `/workspaces/${workspaceId}/workflows/${workflowId}/executions`,
    { method: "POST", body: { input } },
  );
}

export async function getExecutionApi(
  workspaceId: string,
  executionId: string,
) {
  return api<Execution>(
    `/workspaces/${workspaceId}/executions/${executionId}`,
  );
}

export async function cancelExecutionApi(
  workspaceId: string,
  executionId: string,
) {
  return api<Execution>(
    `/workspaces/${workspaceId}/executions/${executionId}/cancel`,
    { method: "POST" },
  );
}

export async function resumeExecutionApi(
  workspaceId: string,
  executionId: string,
) {
  return api<Execution>(
    `/workspaces/${workspaceId}/executions/${executionId}/resume`,
    { method: "POST" },
  );
}
