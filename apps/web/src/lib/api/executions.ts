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
  error: string | null;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface Execution {
  id: string;
  workflowId: string;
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
  workflowVersion: number;
  status: ExecutionStatus;
  trigger: string;
  queuedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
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
