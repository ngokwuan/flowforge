import { create } from "zustand";
import type { Workspace } from "@/lib/api/workspaces";

interface WorkspaceState {
  workspaces: Workspace[];
  current: Workspace | null;
  setWorkspaces: (ws: Workspace[]) => void;
  setCurrent: (ws: Workspace) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  workspaces: [],
  current: null,
  setWorkspaces: (workspaces) =>
    set((state) => ({
      workspaces,
      current: state.current ?? workspaces[0] ?? null,
    })),
  setCurrent: (current) => set({ current }),
}));
