#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# FlowForge Frontend Setup Script
# Tạo toàn bộ frontend cho FlowForge: đăng nhập, đăng ký, quản lý workflow,
# tạo & chỉnh sửa workflow (visual editor), chạy execution & theo dõi real-time.
#
# Yêu cầu: đang đứng ở thư mục root monorepo (chứa apps/web)
# Cách chạy: bash setup-frontend.sh
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

WEB="apps/web"
SRC="$WEB/src"

echo "══════════════════════════════════════════════════════════════"
echo "  FlowForge Frontend Setup"
echo "══════════════════════════════════════════════════════════════"

# ─── 1. Install dependencies ───────────────────────────────────────────────
echo "📦 Installing dependencies..."
pnpm add --filter web \
  zustand \
  @tanstack/react-query \
  react-hook-form \
  @hookform/resolvers \
  zod \
  @xyflow/react \
  lucide-react \
  clsx \
  tailwind-merge \
  class-variance-authority \
  sonner \
  @radix-ui/react-slot \
  @radix-ui/react-dialog \
  @radix-ui/react-dropdown-menu \
  @radix-ui/react-select \
  @radix-ui/react-label \
  @radix-ui/react-separator \
  @radix-ui/react-tooltip \
  @radix-ui/react-avatar \
  @radix-ui/react-tabs

echo "✅ Dependencies installed"

# ─── 1.1 Update build script for Webpack compatibility ───────────────────────
echo "⚙️  Updating build script..."
node -e '
const fs = require("fs");
const p = "apps/web/package.json";
const pkg = JSON.parse(fs.readFileSync(p, "utf8"));
pkg.scripts = pkg.scripts || {};
pkg.scripts.build = "next build --webpack";
fs.writeFileSync(p, JSON.stringify(pkg, null, 2) + "\n");
'

# ─── 2. Update next.config.ts ──────────────────────────────────────────────
echo "⚙️  Configuring Next.js..."
cat > "$WEB/next.config.ts" << 'NEXTCONFIG'
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:4000/api/:path*',
      },
    ];
  },
};

export default nextConfig;
NEXTCONFIG

# ─── 3. Tailwind / globals.css ──────────────────────────────────────────────
echo "🎨 Setting up Tailwind CSS..."
cat > "$SRC/app/globals.css" << 'GLOBALCSS'
@import "tailwindcss";

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

:root {
  --background: #fafafa;
  --foreground: #0a0a0a;
  --card: #ffffff;
  --card-foreground: #0a0a0a;
  --popover: #ffffff;
  --popover-foreground: #0a0a0a;
  --primary: #6d28d9;
  --primary-foreground: #ffffff;
  --secondary: #f3f4f6;
  --secondary-foreground: #1f2937;
  --muted: #f3f4f6;
  --muted-foreground: #6b7280;
  --accent: #ede9fe;
  --accent-foreground: #6d28d9;
  --destructive: #ef4444;
  --destructive-foreground: #ffffff;
  --border: #e5e7eb;
  --input: #e5e7eb;
  --ring: #6d28d9;
  --radius: 0.625rem;
  --sidebar: #ffffff;
  --sidebar-foreground: #374151;
  --sidebar-accent: #f3f4f6;
  --sidebar-accent-foreground: #1f2937;
  --sidebar-border: #e5e7eb;
  --chart-1: #6d28d9;
  --chart-2: #2563eb;
  --chart-3: #059669;
  --chart-4: #d97706;
  --chart-5: #e11d48;
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #09090b;
    --foreground: #fafafa;
    --card: #111113;
    --card-foreground: #fafafa;
    --popover: #111113;
    --popover-foreground: #fafafa;
    --primary: #a78bfa;
    --primary-foreground: #0a0a0a;
    --secondary: #1f2937;
    --secondary-foreground: #f3f4f6;
    --muted: #1f2937;
    --muted-foreground: #9ca3af;
    --accent: #2e1065;
    --accent-foreground: #c4b5fd;
    --destructive: #dc2626;
    --destructive-foreground: #fafafa;
    --border: #27272a;
    --input: #27272a;
    --ring: #a78bfa;
    --sidebar: #111113;
    --sidebar-foreground: #d1d5db;
    --sidebar-accent: #1f2937;
    --sidebar-accent-foreground: #f3f4f6;
    --sidebar-border: #27272a;
    --chart-1: #a78bfa;
    --chart-2: #60a5fa;
    --chart-3: #34d399;
    --chart-4: #fbbf24;
    --chart-5: #fb7185;
  }
}

body {
  background: var(--background);
  color: var(--foreground);
}

/* ── React Flow overrides ─────────────────────────────────────── */
.react-flow__node {
  font-family: var(--font-geist-sans), system-ui, sans-serif;
}
.react-flow__attribution { display: none !important; }

@layer base {
  * { @apply border-border; }
}
GLOBALCSS

# ─── 4. Utility: cn() ──────────────────────────────────────────────────────
echo "🔧 Creating lib utilities..."
mkdir -p "$SRC/lib"

cat > "$SRC/lib/utils.ts" << 'UTILS'
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}
UTILS

# ─── 5. API client ─────────────────────────────────────────────────────────
echo "🌐 Creating API client..."
mkdir -p "$SRC/lib/api"

cat > "$SRC/lib/api/client.ts" << 'APICLIENT'
type RequestOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

let accessToken: string | null = null;
let refreshPromise: Promise<boolean> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

async function refreshToken(): Promise<boolean> {
  try {
    const res = await fetch("/api/v1/auth/refresh", {
      method: "POST",
      credentials: "include",
    });
    if (!res.ok) return false;
    const data = await res.json();
    accessToken = data.accessToken;
    return true;
  } catch {
    return false;
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function api<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, headers = {}, signal } = options;

  const reqHeaders: Record<string, string> = { ...headers };
  if (body !== undefined) {
    reqHeaders["Content-Type"] = "application/json";
  }
  if (accessToken) {
    reqHeaders["Authorization"] = `Bearer ${accessToken}`;
  }

  let res = await fetch(`/api/v1${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    credentials: "include",
    signal,
  });

  // Token expired → try to refresh once
  if (res.status === 401 && accessToken) {
    if (!refreshPromise) {
      refreshPromise = refreshToken().finally(() => {
        refreshPromise = null;
      });
    }
    const ok = await refreshPromise;
    if (ok) {
      reqHeaders["Authorization"] = `Bearer ${accessToken}`;
      res = await fetch(`/api/v1${path}`, {
        method,
        headers: reqHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        credentials: "include",
        signal,
      });
    }
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.code ?? "UNKNOWN",
      data?.message ?? `Request failed with status ${res.status}`,
    );
  }

  return data as T;
}
APICLIENT

# ─── 6. API hooks ──────────────────────────────────────────────────────────
echo "🪝 Creating API hooks..."

cat > "$SRC/lib/api/auth.ts" << 'AUTHAPI'
import { api, setAccessToken } from "./client";

export interface User {
  id: string;
  email: string;
  name: string;
}

interface LoginResponse {
  accessToken: string;
  user: User;
}

interface RegisterResponse {
  id: string;
  email: string;
  name: string;
}

export async function loginApi(email: string, password: string) {
  const data = await api<LoginResponse>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  setAccessToken(data.accessToken);
  return data;
}

export async function registerApi(
  email: string,
  password: string,
  name: string,
) {
  return api<RegisterResponse>("/auth/register", {
    method: "POST",
    body: { email, password, name },
  });
}

export async function logoutApi() {
  await api("/auth/logout", { method: "POST" });
  setAccessToken(null);
}

export async function refreshApi() {
  const data = await api<{ accessToken: string }>("/auth/refresh", {
    method: "POST",
  });
  setAccessToken(data.accessToken);
  return data;
}

export async function meApi() {
  return api<User>("/auth/me");
}
AUTHAPI

cat > "$SRC/lib/api/workspaces.ts" << 'WORKSPACESAPI'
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
WORKSPACESAPI

cat > "$SRC/lib/api/workflows.ts" << 'WORKFLOWSAPI'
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
  data: WorkflowListItem[];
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
WORKFLOWSAPI

cat > "$SRC/lib/api/executions.ts" << 'EXECUTIONSAPI'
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
EXECUTIONSAPI

cat > "$SRC/lib/api/node-types.ts" << 'NODETYPESAPI'
import { api } from "./client";

export interface NodeTypePort {
  name: string;
  label: string;
}

export interface NodeTypeField {
  name: string;
  label: string;
  type: string;
  required?: boolean;
  default?: unknown;
}

export interface NodeType {
  type: string;
  label: string;
  group: string;
  description: string;
  inputs: NodeTypePort[];
  outputs: NodeTypePort[];
  fields: NodeTypeField[];
}

export async function listNodeTypesApi() {
  return api<NodeType[]>("/node-types");
}
NODETYPESAPI

# ─── 7. Auth store (Zustand) ───────────────────────────────────────────────
echo "🔐 Creating auth store..."
mkdir -p "$SRC/stores"

cat > "$SRC/stores/auth-store.ts" << 'AUTHSTORE'
import { create } from "zustand";
import type { User } from "@/lib/api/auth";
import { meApi, refreshApi, loginApi, logoutApi } from "@/lib/api/auth";

interface AuthState {
  user: User | null;
  loading: boolean;
  initialized: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  initialized: false,

  login: async (email, password) => {
    set({ loading: true });
    try {
      const data = await loginApi(email, password);
      set({ user: data.user, loading: false });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  logout: async () => {
    await logoutApi();
    set({ user: null });
  },

  initialize: async () => {
    try {
      await refreshApi();
      const user = await meApi();
      set({ user, initialized: true });
    } catch {
      set({ user: null, initialized: true });
    }
  },
}));
AUTHSTORE

# ─── 8. Workspace store ────────────────────────────────────────────────────
cat > "$SRC/stores/workspace-store.ts" << 'WSSTORE'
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
WSSTORE

# ─── 9. Query provider ─────────────────────────────────────────────────────
echo "📡 Creating providers..."
mkdir -p "$SRC/providers"

cat > "$SRC/providers/query-provider.tsx" << 'QUERYPROVIDER'
"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
QUERYPROVIDER

cat > "$SRC/providers/auth-provider.tsx" << 'AUTHPROVIDER'
"use client";

import { useEffect, type ReactNode } from "react";
import { useAuthStore } from "@/stores/auth-store";

export function AuthProvider({ children }: { children: ReactNode }) {
  const initialize = useAuthStore((s) => s.initialize);
  const initialized = useAuthStore((s) => s.initialized);

  useEffect(() => {
    initialize();
  }, [initialize]);

  if (!initialized) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}
AUTHPROVIDER

# ─── 10. UI components (shadcn-style, hand-written) ────────────────────────
echo "🧩 Creating UI components..."
mkdir -p "$SRC/components/ui"

cat > "$SRC/components/ui/button.tsx" << 'BUTTONUI'
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-12 rounded-lg px-8 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
BUTTONUI

cat > "$SRC/components/ui/input.tsx" << 'INPUTUI'
import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    className={cn(
      "flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    ref={ref}
    {...props}
  />
));
Input.displayName = "Input";

export { Input };
INPUTUI

cat > "$SRC/components/ui/label.tsx" << 'LABELUI'
"use client";

import * as LabelPrimitive from "@radix-ui/react-label";
import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

const labelVariants = cva(
  "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
);

const Label = forwardRef<
  HTMLLabelElement,
  ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
    VariantProps<typeof labelVariants>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(labelVariants(), className)}
    {...props}
  />
));
Label.displayName = LabelPrimitive.Root.displayName;

export { Label };
LABELUI

cat > "$SRC/components/ui/card.tsx" << 'CARDUI'
import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-xl border bg-card text-card-foreground shadow-sm",
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = "Card";

const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex flex-col gap-1.5 p-6", className)}
      {...props}
    />
  ),
);
CardHeader.displayName = "CardHeader";

const CardTitle = forwardRef<
  HTMLParagraphElement,
  HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn("text-2xl font-semibold leading-none tracking-tight", className)}
    {...props}
  />
));
CardTitle.displayName = "CardTitle";

const CardDescription = forwardRef<
  HTMLParagraphElement,
  HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
CardDescription.displayName = "CardDescription";

const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
  ),
);
CardContent.displayName = "CardContent";

const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex items-center p-6 pt-0", className)}
      {...props}
    />
  ),
);
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
CARDUI

cat > "$SRC/components/ui/badge.tsx" << 'BADGEUI'
import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground",
        outline: "text-foreground",
        success: "border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
        warning: "border-transparent bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

interface BadgeProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
BADGEUI

cat > "$SRC/components/ui/dialog.tsx" << 'DIALOGUI'
"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;
const DialogPortal = DialogPrimitive.Portal;

const DialogOverlay = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 rounded-2xl border bg-card p-6 shadow-2xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]",
        className,
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
));
DialogContent.displayName = DialogPrimitive.Content.displayName;

function DialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col gap-1.5 text-center sm:text-left", className)}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse sm:flex-row sm:justify-end sm:gap-2",
        className,
      )}
      {...props}
    />
  );
}

const DialogTitle = forwardRef<
  HTMLHeadingElement,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-lg font-semibold leading-none tracking-tight", className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = forwardRef<
  HTMLParagraphElement,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
DIALOGUI

cat > "$SRC/components/ui/separator.tsx" << 'SEPARATORUI'
"use client";

import * as SeparatorPrimitive from "@radix-ui/react-separator";
import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

const Separator = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof SeparatorPrimitive.Root>
>(
  (
    { className, orientation = "horizontal", decorative = true, ...props },
    ref,
  ) => (
    <SeparatorPrimitive.Root
      ref={ref}
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "shrink-0 bg-border",
        orientation === "horizontal" ? "h-[1px] w-full" : "h-full w-[1px]",
        className,
      )}
      {...props}
    />
  ),
);
Separator.displayName = SeparatorPrimitive.Root.displayName;

export { Separator };
SEPARATORUI

cat > "$SRC/components/ui/skeleton.tsx" << 'SKELETONUI'
import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}

export { Skeleton };
SKELETONUI

cat > "$SRC/components/ui/tooltip.tsx" << 'TOOLTIPUI'
"use client";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

const TooltipProvider = TooltipPrimitive.Provider;
const Tooltip = TooltipPrimitive.Root;
const TooltipTrigger = TooltipPrimitive.Trigger;

const TooltipContent = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 4, ...props }, ref) => (
  <TooltipPrimitive.Content
    ref={ref}
    sideOffset={sideOffset}
    className={cn(
      "z-50 overflow-hidden rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95",
      className,
    )}
    {...props}
  />
));
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
TOOLTIPUI

# ─── 11. Auth pages ────────────────────────────────────────────────────────
echo "🔑 Creating auth pages..."
mkdir -p "$SRC/app/(auth)/login"
mkdir -p "$SRC/app/(auth)/register"

cat > "$SRC/app/(auth)/layout.tsx" << 'AUTHLAYOUT'
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-violet-50 via-background to-blue-50 dark:from-violet-950/20 dark:via-background dark:to-blue-950/20 p-4">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">
          FlowForge
        </h1>
        <p className="mt-2 text-muted-foreground">
          Visual workflow automation
        </p>
      </div>
      {children}
    </div>
  );
}
AUTHLAYOUT

cat > "$SRC/app/(auth)/login/page.tsx" << 'LOGINPAGE'
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuthStore } from "@/stores/auth-store";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const loginSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(1, "Nhập mật khẩu"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(data: LoginForm) {
    setError("");
    try {
      await login(data.email, data.password);
      router.push("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Đã xảy ra lỗi, vui lòng thử lại");
      }
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Đăng nhập</CardTitle>
        <CardDescription>
          Đăng nhập để tiếp tục với FlowForge
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Mật khẩu</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
          </Button>
          <p className="text-sm text-muted-foreground">
            Chưa có tài khoản?{" "}
            <Link
              href="/register"
              className="font-medium text-primary hover:underline"
            >
              Đăng ký
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
LOGINPAGE

cat > "$SRC/app/(auth)/register/page.tsx" << 'REGISTERPAGE'
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { registerApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const registerSchema = z.object({
  name: z.string().min(1, "Nhập tên").max(100),
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(128),
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(data: RegisterForm) {
    setError("");
    try {
      await registerApi(data.email, data.password, data.name);
      router.push("/login");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Đã xảy ra lỗi, vui lòng thử lại");
      }
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Đăng ký</CardTitle>
        <CardDescription>Tạo tài khoản FlowForge mới</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="name">Tên</Label>
            <Input
              id="name"
              placeholder="Nguyễn Văn A"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Mật khẩu</Label>
            <Input
              id="password"
              type="password"
              placeholder="Tối thiểu 8 ký tự"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Đang đăng ký..." : "Đăng ký"}
          </Button>
          <p className="text-sm text-muted-foreground">
            Đã có tài khoản?{" "}
            <Link
              href="/login"
              className="font-medium text-primary hover:underline"
            >
              Đăng nhập
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
REGISTERPAGE

# ─── 12. Dashboard layout & sidebar ────────────────────────────────────────
echo "📐 Creating dashboard layout..."
mkdir -p "$SRC/app/(dashboard)"
mkdir -p "$SRC/components/layout"

cat > "$SRC/components/layout/sidebar.tsx" << 'SIDEBAR'
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Workflow,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workflows", label: "Workflows", icon: Workflow },
];

export function Sidebar() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const workspace = useWorkspaceStore((s) => s.current);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "flex h-screen flex-col border-r bg-sidebar transition-all duration-200",
          collapsed ? "w-16" : "w-64",
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 border-b px-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">
            F
          </div>
          {!collapsed && (
            <span className="text-lg font-bold bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">
              FlowForge
            </span>
          )}
        </div>

        {/* Workspace name */}
        {!collapsed && workspace && (
          <div className="border-b px-4 py-3">
            <p className="text-xs text-muted-foreground">Workspace</p>
            <p className="truncate text-sm font-medium">{workspace.name}</p>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 space-y-1 p-2">
          {navItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const link = (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  collapsed && "justify-center px-0",
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {!collapsed && item.label}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>{link}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }
            return link;
          })}
        </nav>

        {/* User & collapse */}
        <div className="border-t p-2 space-y-2">
          {!collapsed && user && (
            <div className="flex items-center gap-3 rounded-lg px-3 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                {user.name[0]?.toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>
          )}
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() => setCollapsed((c) => !c)}
                >
                  {collapsed ? (
                    <ChevronRight className="h-4 w-4" />
                  ) : (
                    <ChevronLeft className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {collapsed ? "Mở rộng" : "Thu gọn"}
              </TooltipContent>
            </Tooltip>
            {!collapsed && (
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto text-muted-foreground"
                onClick={() => logout()}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Đăng xuất
              </Button>
            )}
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}
SIDEBAR

cat > "$SRC/app/(dashboard)/layout.tsx" << 'DASHLAYOUT'
"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth-store";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { listWorkspacesApi } from "@/lib/api/workspaces";
import { Sidebar } from "@/components/layout/sidebar";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const router = useRouter();
  const setWorkspaces = useWorkspaceStore((s) => s.setWorkspaces);

  useEffect(() => {
    if (!user) {
      router.replace("/login");
    }
  }, [user, router]);

  const { data: workspaces } = useQuery({
    queryKey: ["workspaces"],
    queryFn: listWorkspacesApi,
    enabled: !!user,
  });

  useEffect(() => {
    if (workspaces) setWorkspaces(workspaces);
  }, [workspaces, setWorkspaces]);

  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-auto bg-background">{children}</main>
    </div>
  );
}
DASHLAYOUT

# ─── 13. Dashboard page ────────────────────────────────────────────────────
echo "📊 Creating dashboard page..."

cat > "$SRC/app/(dashboard)/page.tsx" << 'DASHPAGE'
"use client";

import { useQuery } from "@tanstack/react-query";
import { Workflow, Play, CheckCircle2, AlertCircle } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { listWorkflowsApi } from "@/lib/api/workflows";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const workspace = useWorkspaceStore((s) => s.current);

  const { data, isLoading } = useQuery({
    queryKey: ["workflows", workspace?.id],
    queryFn: () => listWorkflowsApi(workspace!.id),
    enabled: !!workspace,
  });

  const workflows = data?.data ?? [];
  const active = workflows.filter((w) => w.isActive).length;

  const stats = [
    {
      title: "Tổng workflows",
      value: workflows.length,
      icon: Workflow,
      color: "text-violet-600",
      bg: "bg-violet-100 dark:bg-violet-900/30",
    },
    {
      title: "Đang hoạt động",
      value: active,
      icon: Play,
      color: "text-emerald-600",
      bg: "bg-emerald-100 dark:bg-emerald-900/30",
    },
    {
      title: "Tạm dừng",
      value: workflows.length - active,
      icon: AlertCircle,
      color: "text-amber-600",
      bg: "bg-amber-100 dark:bg-amber-900/30",
    },
    {
      title: "Workspace",
      value: workspace?.name ?? "—",
      icon: CheckCircle2,
      color: "text-blue-600",
      bg: "bg-blue-100 dark:bg-blue-900/30",
    },
  ];

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Tổng quan về workspace của bạn
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) =>
          isLoading ? (
            <Skeleton key={stat.title} className="h-32 rounded-xl" />
          ) : (
            <Card key={stat.title} className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`rounded-lg p-2 ${stat.bg}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          ),
        )}
      </div>
    </div>
  );
}
DASHPAGE

# ─── 14. Workflow list page ─────────────────────────────────────────────────
echo "📋 Creating workflow list..."
mkdir -p "$SRC/app/(dashboard)/workflows"
mkdir -p "$SRC/components/workflows"

cat > "$SRC/components/workflows/create-workflow-dialog.tsx" << 'CREATEWFDIALOG'
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { createWorkflowApi } from "@/lib/api/workflows";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const schema = z.object({
  name: z.string().min(1, "Nhập tên workflow").max(100),
  description: z.string().max(500).optional(),
});

type FormData = z.infer<typeof schema>;

const DEFAULT_DEFINITION = {
  nodes: [
    {
      id: "trigger-1",
      type: "trigger.manual",
      name: "Manual Trigger",
      config: {},
      position: { x: 250, y: 100 },
    },
  ],
  edges: [],
};

export function CreateWorkflowDialog() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const workspace = useWorkspaceStore((s) => s.current);
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      createWorkflowApi(workspace!.id, {
        name: data.name,
        description: data.description,
        definition: DEFAULT_DEFINITION,
      }),
    onSuccess: (workflow) => {
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
      setOpen(false);
      reset();
      router.push(`/workflows/${workflow.id}`);
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Tạo workflow
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tạo workflow mới</DialogTitle>
          <DialogDescription>
            Bắt đầu với một trigger node. Bạn có thể thêm node sau.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((data) => mutation.mutate(data))}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="wf-name">Tên</Label>
              <Input
                id="wf-name"
                placeholder="My Workflow"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="wf-desc">Mô tả (tùy chọn)</Label>
              <Input
                id="wf-desc"
                placeholder="Mô tả ngắn gọn..."
                {...register("description")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="submit"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Đang tạo..." : "Tạo workflow"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
CREATEWFDIALOG

cat > "$SRC/components/workflows/status-badge.tsx" << 'STATUSBADGE'
import { Badge } from "@/components/ui/badge";
import type { ExecutionStatus } from "@/lib/api/executions";

const statusConfig: Record<
  ExecutionStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "success" | "warning" | "outline" }
> = {
  QUEUED: { label: "Đang chờ", variant: "secondary" },
  RUNNING: { label: "Đang chạy", variant: "warning" },
  SUCCESS: { label: "Thành công", variant: "success" },
  FAILED: { label: "Thất bại", variant: "destructive" },
  CANCELLED: { label: "Đã hủy", variant: "outline" },
};

export function StatusBadge({ status }: { status: ExecutionStatus }) {
  const config = statusConfig[status] ?? {
    label: status,
    variant: "outline" as const,
  };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
STATUSBADGE

cat > "$SRC/app/(dashboard)/workflows/page.tsx" << 'WFLISTPAGE'
"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Workflow as WorkflowIcon, Clock } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { listWorkflowsApi } from "@/lib/api/workflows";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateWorkflowDialog } from "@/components/workflows/create-workflow-dialog";

export default function WorkflowsPage() {
  const workspace = useWorkspaceStore((s) => s.current);

  const { data, isLoading } = useQuery({
    queryKey: ["workflows", workspace?.id],
    queryFn: () => listWorkflowsApi(workspace!.id),
    enabled: !!workspace,
  });

  const workflows = data?.data ?? [];

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Workflows</h1>
          <p className="text-muted-foreground mt-1">
            Quản lý và tự động hóa quy trình
          </p>
        </div>
        <CreateWorkflowDialog />
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : workflows.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16">
          <WorkflowIcon className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-medium">Chưa có workflow</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Tạo workflow đầu tiên để bắt đầu
          </p>
          <div className="mt-6">
            <CreateWorkflowDialog />
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workflows.map((wf) => (
            <Link key={wf.id} href={`/workflows/${wf.id}`}>
              <Card className="group cursor-pointer transition-all hover:shadow-md hover:border-primary/30">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-900/30">
                        <WorkflowIcon className="h-5 w-5 text-violet-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold group-hover:text-primary transition-colors">
                          {wf.name}
                        </h3>
                        {wf.description && (
                          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                            {wf.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant={wf.isActive ? "success" : "secondary"}>
                      {wf.isActive ? "Active" : "Draft"}
                    </Badge>
                  </div>
                  <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDate(wf.updatedAt)}
                    </span>
                    <span>v{wf.version}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
WFLISTPAGE

# ─── 15. Workflow editor (visual, with React Flow) ──────────────────────────
echo "🎨 Creating visual workflow editor..."
mkdir -p "$SRC/app/(dashboard)/workflows/[workflowId]"
mkdir -p "$SRC/components/editor"

cat > "$SRC/components/editor/custom-node.tsx" << 'CUSTOMNODE'
"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  Zap,
  Globe,
  GitBranch,
  Code,
  Mail,
  Clock,
  Webhook,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const iconMap: Record<string, LucideIcon> = {
  "trigger.manual": Zap,
  "trigger.webhook": Webhook,
  "trigger.cron": Clock,
  "http.request": Globe,
  "logic.if": GitBranch,
  "code.javascript": Code,
  "email.send": Mail,
};

const colorMap: Record<string, string> = {
  trigger: "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40",
  http: "border-blue-400 bg-blue-50 dark:bg-blue-950/40",
  logic: "border-amber-400 bg-amber-50 dark:bg-amber-950/40",
  code: "border-purple-400 bg-purple-50 dark:bg-purple-950/40",
  email: "border-pink-400 bg-pink-50 dark:bg-pink-950/40",
};

interface CustomNodeData {
  label: string;
  nodeType: string;
  [key: string]: unknown;
}

function CustomNodeComponent({ data, selected }: NodeProps & { data: CustomNodeData }) {
  const group = (data.nodeType ?? "").split(".")[0];
  const Icon = iconMap[data.nodeType] ?? Zap;
  const isTrigger = (data.nodeType ?? "").startsWith("trigger.");
  const colorClass = colorMap[group] ?? "border-gray-300 bg-gray-50 dark:bg-gray-900/40";

  return (
    <>
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-3 !w-3 !border-2 !border-white !bg-gray-400"
        />
      )}
      <div
        className={cn(
          "min-w-[160px] rounded-xl border-2 px-4 py-3 shadow-sm transition-shadow",
          colorClass,
          selected && "ring-2 ring-primary ring-offset-2 shadow-lg",
        )}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/80 dark:bg-black/20 shadow-sm">
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{data.label}</p>
            <p className="truncate text-[10px] text-muted-foreground">
              {data.nodeType}
            </p>
          </div>
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-white !bg-primary"
      />
    </>
  );
}

export const CustomNode = memo(CustomNodeComponent);
CUSTOMNODE

cat > "$SRC/components/editor/workflow-canvas.tsx" << 'WFCANVAS'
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
WFCANVAS

cat > "$SRC/components/editor/add-node-panel.tsx" << 'ADDNODEPANEL'
"use client";

import { useState } from "react";
import {
  Zap,
  Globe,
  GitBranch,
  Code,
  Mail,
  Clock,
  Webhook,
  Search,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface NodeTemplate {
  type: string;
  name: string;
  group: string;
  icon: LucideIcon;
  color: string;
}

const TEMPLATES: NodeTemplate[] = [
  { type: "trigger.manual", name: "Manual Trigger", group: "Trigger", icon: Zap, color: "text-emerald-600" },
  { type: "trigger.webhook", name: "Webhook", group: "Trigger", icon: Webhook, color: "text-emerald-600" },
  { type: "trigger.cron", name: "Schedule", group: "Trigger", icon: Clock, color: "text-emerald-600" },
  { type: "http.request", name: "HTTP Request", group: "Action", icon: Globe, color: "text-blue-600" },
  { type: "logic.if", name: "IF Condition", group: "Logic", icon: GitBranch, color: "text-amber-600" },
  { type: "code.javascript", name: "JavaScript", group: "Code", icon: Code, color: "text-purple-600" },
  { type: "email.send", name: "Send Email", group: "Action", icon: Mail, color: "text-pink-600" },
];

interface AddNodePanelProps {
  onAdd: (type: string, name: string) => void;
}

export function AddNodePanel({ onAdd }: AddNodePanelProps) {
  const [search, setSearch] = useState("");

  const filtered = TEMPLATES.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.type.toLowerCase().includes(search.toLowerCase()),
  );

  const groups = [...new Set(filtered.map((t) => t.group))];

  return (
    <div className="w-64 border-l bg-card flex flex-col">
      <div className="border-b p-3">
        <h3 className="text-sm font-semibold mb-2">Thêm node</h3>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm..."
            className="pl-8 h-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      <div className="flex-1 overflow-auto p-2 space-y-4">
        {groups.map((group) => (
          <div key={group}>
            <p className="text-xs font-medium text-muted-foreground px-2 mb-1">
              {group}
            </p>
            <div className="space-y-0.5">
              {filtered
                .filter((t) => t.group === group)
                .map((template) => (
                  <button
                    key={template.type}
                    type="button"
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors",
                      "hover:bg-accent text-left cursor-pointer",
                    )}
                    onClick={() => onAdd(template.type, template.name)}
                  >
                    <template.icon
                      className={cn("h-4 w-4 shrink-0", template.color)}
                    />
                    <span className="truncate">{template.name}</span>
                    <Plus className="ml-auto h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100" />
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
ADDNODEPANEL

cat > "$SRC/components/editor/execution-panel.tsx" << 'EXECPANEL'
"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Play,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  SkipForward,
  RefreshCw,
} from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { getExecutionApi, type Execution, type ExecutionStatus } from "@/lib/api/executions";
import { StatusBadge } from "@/components/workflows/status-badge";
import { Button } from "@/components/ui/button";
import { cn, formatDate } from "@/lib/utils";

interface ExecutionPanelProps {
  executionId: string | null;
  onClose: () => void;
}

const stepStatusIcon: Record<string, typeof CheckCircle2> = {
  PENDING: Clock,
  RUNNING: Loader2,
  SUCCESS: CheckCircle2,
  FAILED: XCircle,
  SKIPPED: SkipForward,
};

const stepStatusColor: Record<string, string> = {
  PENDING: "text-gray-400",
  RUNNING: "text-blue-500 animate-spin",
  SUCCESS: "text-emerald-500",
  FAILED: "text-red-500",
  SKIPPED: "text-gray-400",
};

export function ExecutionPanel({ executionId, onClose }: ExecutionPanelProps) {
  const workspace = useWorkspaceStore((s) => s.current);

  const { data: execution, refetch } = useQuery({
    queryKey: ["execution", executionId],
    queryFn: () => getExecutionApi(workspace!.id, executionId!),
    enabled: !!executionId && !!workspace,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "QUEUED" || status === "RUNNING") return 1000;
      return false;
    },
  });

  if (!executionId || !execution) return null;

  const isRunning = execution.status === "QUEUED" || execution.status === "RUNNING";

  return (
    <div className="w-80 border-l bg-card flex flex-col">
      <div className="flex items-center justify-between border-b p-4">
        <div>
          <h3 className="text-sm font-semibold">Execution</h3>
          <p className="text-xs text-muted-foreground font-mono">
            {execution.id.slice(0, 8)}...
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={execution.status} />
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </div>
      </div>

      {/* Timeline */}
      <div className="flex-1 overflow-auto p-4 space-y-3">
        <div className="text-xs text-muted-foreground space-y-1">
          <p>Queued: {formatDate(execution.queuedAt)}</p>
          {execution.startedAt && (
            <p>Started: {formatDate(execution.startedAt)}</p>
          )}
          {execution.finishedAt && (
            <p>Finished: {formatDate(execution.finishedAt)}</p>
          )}
        </div>

        {execution.error && (
          <div className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
            {execution.error}
          </div>
        )}

        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Steps</p>
          {execution.steps.map((step) => {
            const Icon = stepStatusIcon[step.status] ?? Clock;
            return (
              <div
                key={step.nodeId}
                className="flex items-center gap-2.5 rounded-lg border p-2.5"
              >
                <Icon
                  className={cn("h-4 w-4 shrink-0", stepStatusColor[step.status])}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{step.nodeId}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {step.nodeType}
                  </p>
                </div>
                {step.error && (
                  <span className="text-[10px] text-destructive">Error</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {isRunning && (
        <div className="border-t p-4">
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Đang theo dõi...
          </div>
        </div>
      )}
    </div>
  );
}
EXECPANEL

cat > "$SRC/app/(dashboard)/workflows/[workflowId]/page.tsx" << 'WFEDITORPAGE'
"use client";

import { useCallback, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Save,
  Play,
  Loader2,
  MoreVertical,
  Trash2,
} from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import {
  getWorkflowApi,
  updateWorkflowApi,
  deleteWorkflowApi,
  type WorkflowDefinition,
} from "@/lib/api/workflows";
import { createExecutionApi } from "@/lib/api/executions";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkflowCanvas } from "@/components/editor/workflow-canvas";
import { AddNodePanel } from "@/components/editor/add-node-panel";
import { ExecutionPanel } from "@/components/editor/execution-panel";

export default function WorkflowEditorPage() {
  const params = useParams<{ workflowId: string }>();
  const router = useRouter();
  const workspace = useWorkspaceStore((s) => s.current);
  const queryClient = useQueryClient();

  const [localDef, setLocalDef] = useState<WorkflowDefinition | null>(null);
  const [executionId, setExecutionId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const { data: workflow, isLoading } = useQuery({
    queryKey: ["workflow", params.workflowId],
    queryFn: () => getWorkflowApi(workspace!.id, params.workflowId),
    enabled: !!workspace,
  });

  const currentDef = localDef ?? workflow?.definition;

  const handleChange = useCallback(
    (def: WorkflowDefinition) => {
      setLocalDef(def);
      setDirty(true);
    },
    [],
  );

  const saveMutation = useMutation({
    mutationFn: () =>
      updateWorkflowApi(workspace!.id, params.workflowId, {
        version: workflow!.version,
        definition: localDef!,
      }),
    onSuccess: () => {
      setDirty(false);
      queryClient.invalidateQueries({
        queryKey: ["workflow", params.workflowId],
      });
    },
  });

  const runMutation = useMutation({
    mutationFn: () =>
      createExecutionApi(workspace!.id, params.workflowId),
    onSuccess: (exec) => {
      setExecutionId(exec.id);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteWorkflowApi(workspace!.id, params.workflowId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
      router.push("/workflows");
    },
  });

  const handleAddNode = useCallback(
    (type: string, name: string) => {
      if (!currentDef) return;
      const id = `${type.replace(".", "-")}-${Date.now()}`;
      const maxY = Math.max(0, ...currentDef.nodes.map((n) => n.position.y));
      const newNode = {
        id,
        type,
        name,
        config: {},
        position: { x: 400, y: maxY + 120 },
      };
      const newDef = { ...currentDef, nodes: [...currentDef.nodes, newNode] };
      setLocalDef(newDef);
      setDirty(true);
    },
    [currentDef],
  );

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Skeleton className="h-96 w-96" />
      </div>
    );
  }

  if (!workflow || !currentDef) return null;

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b bg-card px-4 py-2">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/workflows")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-sm font-semibold">{workflow.name}</h2>
            <p className="text-xs text-muted-foreground">
              v{workflow.version} · {dirty ? "Chưa lưu" : "Đã lưu"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!dirty || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Lưu
          </Button>
          <Button
            size="sm"
            disabled={runMutation.isPending}
            onClick={() => runMutation.mutate()}
          >
            {runMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Play className="mr-2 h-4 w-4" />
            )}
            Chạy
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={() => {
              if (confirm("Xóa workflow này?")) deleteMutation.mutate();
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Canvas + Panels */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1">
          <WorkflowCanvas definition={currentDef} onChange={handleChange} />
        </div>
        <AddNodePanel onAdd={handleAddNode} />
        {executionId && (
          <ExecutionPanel
            executionId={executionId}
            onClose={() => setExecutionId(null)}
          />
        )}
      </div>
    </div>
  );
}
WFEDITORPAGE

# ─── 16. Root layout ───────────────────────────────────────────────────────
echo "🏗️  Updating root layout..."
cat > "$SRC/app/layout.tsx" << 'ROOTLAYOUT'
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { QueryProvider } from "@/providers/query-provider";
import { AuthProvider } from "@/providers/auth-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FlowForge — Visual Workflow Automation",
  description: "Build, run and monitor automated workflows visually",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <QueryProvider>
          <AuthProvider>{children}</AuthProvider>
        </QueryProvider>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
ROOTLAYOUT

# ─── 17. Clean up default page ──────────────────────────────────────────────
echo "🧹 Ensuring (dashboard)/page.tsx serves / route..."
rm -f "$SRC/app/page.tsx"

echo ""
echo "══════════════════════════════════════════════════════════════"
echo "  ✅ Frontend setup complete!"
echo "══════════════════════════════════════════════════════════════"
echo ""
echo "Next steps:"
echo "  1. cd apps/web"
echo "  2. pnpm dev"
echo "  3. Open http://localhost:3000"
echo ""
echo "Make sure the API is running on http://localhost:4000"
echo ""



