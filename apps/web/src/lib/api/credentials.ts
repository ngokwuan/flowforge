import { api } from "./client";

export type CredentialType =
  | "http_bearer"
  | "telegram_bot"
  | "smtp_resend"
  | "llm_api"
  | "custom";

export interface CredentialSummary {
  id: string;
  name: string;
  type: CredentialType | string;
  createdAt: string;
  updatedAt: string;
}

export async function listCredentialsApi(workspaceId: string) {
  return api<CredentialSummary[]>(`/workspaces/${workspaceId}/credentials`);
}

export async function createCredentialApi(
  workspaceId: string,
  body: { name: string; type: CredentialType; secret: string },
) {
  return api<CredentialSummary>(`/workspaces/${workspaceId}/credentials`, {
    method: "POST",
    body,
  });
}

export async function deleteCredentialApi(
  workspaceId: string,
  credentialId: string,
) {
  return api(`/workspaces/${workspaceId}/credentials/${credentialId}`, {
    method: "DELETE",
  });
}
