import { api } from "./client";

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  role: string;
  createdAt: string;
}

export async function listWorkspacesApi() {
  return api<Workspace[]>("/workspaces");
}

export async function getWorkspaceApi(workspaceId: string) {
  return api<Workspace>(`/workspaces/${workspaceId}`);
}
