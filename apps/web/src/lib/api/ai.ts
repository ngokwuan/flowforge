import { api } from "./client";
import type { WorkflowDefinition } from "./workflows";

export interface GeneratedWorkflowResponse {
  name: string;
  description: string;
  definition: WorkflowDefinition;
  provider: string;
}

export interface ExplainExecutionResponse {
  provider: string;
  explanation: string;
  suggestions: string[];
}

export async function generateWorkflowAiApi(
  workspaceId: string,
  prompt: string,
) {
  return api<GeneratedWorkflowResponse>(
    `/workspaces/${workspaceId}/ai/generate-workflow`,
    { method: "POST", body: { prompt } },
  );
}

export async function explainExecutionAiApi(
  workspaceId: string,
  executionId: string,
) {
  return api<ExplainExecutionResponse>(
    `/workspaces/${workspaceId}/ai/explain-execution`,
    { method: "POST", body: { executionId } },
  );
}
