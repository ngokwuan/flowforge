import { api } from "./client";

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  role: string;
  createdAt: string;
}

export interface WorkspaceMember {
  id: string;
  role: "OWNER" | "EDITOR" | "VIEWER";
  createdAt: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

export async function listWorkspacesApi() {
  return api<Workspace[]>("/workspaces");
}

export async function getWorkspaceApi(workspaceId: string) {
  return api<Workspace>(`/workspaces/${workspaceId}`);
}

export async function updateWorkspaceApi(workspaceId: string, name: string) {
  return api<Workspace>(`/workspaces/${workspaceId}`, {
    method: "PATCH",
    body: { name },
  });
}

export async function listWorkspaceMembersApi(workspaceId: string) {
  return api<WorkspaceMember[]>(`/workspaces/${workspaceId}/members`);
}

export async function addWorkspaceMemberApi(
  workspaceId: string,
  body: { email: string; role: "EDITOR" | "VIEWER" },
) {
  return api<WorkspaceMember>(`/workspaces/${workspaceId}/members`, {
    method: "POST",
    body,
  });
}
