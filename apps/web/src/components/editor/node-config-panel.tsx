"use client";

import { useState, type KeyboardEvent } from "react";
import {
  X,
  Trash2,
  Plus,
  Clock,
  Code,
  GitBranch,
  Globe,
  Zap,
  Copy,
  Check,
} from "lucide-react";
import type { WorkflowNode } from "@/lib/api/workflows";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface NodeConfigPanelProps {
  node: WorkflowNode;
  onUpdate: (updated: WorkflowNode) => void;
  onDelete: (nodeId: string) => void;
  onClose: () => void;
}

const CRON_PRESETS = [
  { label: "Mỗi phút", cron: "* * * * *" },
  { label: "Mỗi 5 phút", cron: "*/5 * * * *" },
  { label: "Mỗi 15 phút", cron: "*/15 * * * *" },
  { label: "Mỗi giờ", cron: "0 * * * *" },
  { label: "Hàng ngày 09:00", cron: "0 9 * * *" },
  { label: "Thứ 2 - Thứ 6 (09:00)", cron: "0 9 * * 1-5" },
  { label: "Chủ nhật 00:00", cron: "0 0 * * 0" },
];

const TIMEZONES = [
  "Asia/Ho_Chi_Minh",
  "UTC",
  "Asia/Bangkok",
  "Asia/Tokyo",
  "Asia/Singapore",
  "America/New_York",
  "Europe/London",
];

const IF_OPERATORS = [
  { value: "equals", label: "Bằng (equals)" },
  { value: "notEquals", label: "Khác (notEquals)" },
  { value: "contains", label: "Chứa (contains)" },
  { value: "gt", label: "Lớn hơn (>)" },
  { value: "gte", label: "Lớn hơn hoặc bằng (>=)" },
  { value: "lt", label: "Nhỏ hơn (<)" },
  { value: "lte", label: "Nhỏ hơn hoặc bằng (<=)" },
  { value: "isEmpty", label: "Rỗng (isEmpty)" },
  { value: "isNotEmpty", label: "Không rỗng (isNotEmpty)" },
];

const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"];

type ValueKind = "text" | "number" | "boolean";

function detectKind(val: unknown): ValueKind {
  if (typeof val === "number") return "number";
  if (typeof val === "boolean") return "boolean";
  return "text";
}

function toDisplayString(val: unknown): string {
  if (val === undefined || val === null) return "";
  if (typeof val === "string") return val;
  return String(val);
}

function parseByKind(raw: string, kind: ValueKind): unknown {
  if (kind === "number") {
    const n = Number(raw);
    return raw.trim() === "" || Number.isNaN(n) ? 0 : n;
  }
  if (kind === "boolean") {
    return raw === "true";
  }
  return raw;
}

const NODE_META: Record<
  string,
  { label: string; icon: typeof Zap; color: string }
> = {
  "trigger.manual": {
    label: "Manual Trigger",
    icon: Zap,
    color: "text-emerald-600",
  },
  "trigger.cron": {
    label: "Schedule",
    icon: Clock,
    color: "text-emerald-600",
  },
  "http.request": {
    label: "HTTP Request",
    icon: Globe,
    color: "text-blue-600",
  },
  "logic.if": {
    label: "IF Condition",
    icon: GitBranch,
    color: "text-amber-600",
  },
  "code.javascript": {
    label: "JavaScript",
    icon: Code,
    color: "text-purple-600",
  },
};

export function NodeConfigPanel({
  node,
  onUpdate,
  onDelete,
  onClose,
}: NodeConfigPanelProps) {
  const [copied, setCopied] = useState(false);

  const meta = NODE_META[node.type] ?? {
    label: node.type,
    icon: Zap,
    color: "text-foreground",
  };
  const Icon = meta.icon;
  const config = node.config ?? {};

  const updateName = (name: string) => {
    onUpdate({ ...node, name });
  };

  const updateConfig = (patch: Record<string, unknown>) => {
    onUpdate({
      ...node,
      config: { ...config, ...patch },
    });
  };

  const copyExpr = () => {
    navigator.clipboard?.writeText(`{{steps.${node.id}.output}}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="w-80 lg:w-96 border-l bg-card flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <Icon className={`h-4 w-4 shrink-0 ${meta.color}`} />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold truncate">Cài đặt Node</h3>
            <p className="text-[11px] text-muted-foreground truncate">
              {meta.label}
            </p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} title="Đóng">
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-auto p-4 space-y-5">
        {/* General Info */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="node-name">Tên node</Label>
            <Input
              id="node-name"
              value={node.name}
              onChange={(e) => updateName(e.target.value)}
              placeholder="Tên hiển thị..."
            />
          </div>

          <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-xs">
            <div className="min-w-0">
              <span className="text-muted-foreground">ID: </span>
              <code className="font-mono text-foreground">{node.id}</code>
            </div>
            <button
              type="button"
              onClick={copyExpr}
              className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline shrink-0 cursor-pointer"
              title="Sao chép biểu thức output"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" /> Đã chép
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy output
                </>
              )}
            </button>
          </div>
        </div>

        {/* Type-specific settings */}
        {node.type === "trigger.manual" && (
          <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground space-y-1">
            <p className="font-medium text-foreground">Kích hoạt thủ công</p>
            <p>
              Workflow bắt đầu chạy khi bạn nhấn nút <strong>Chạy</strong> trên
              thanh công cụ. Dữ liệu đầu vào có thể truy cập qua{" "}
              <code>{"{{trigger}}"}</code>.
            </p>
          </div>
        )}

        {node.type === "trigger.cron" && (
          <CronConfigFields config={config} onUpdateConfig={updateConfig} />
        )}

        {node.type === "http.request" && (
          <HttpConfigFields config={config} onUpdateConfig={updateConfig} />
        )}

        {node.type === "logic.if" && (
          <IfConfigFields config={config} onUpdateConfig={updateConfig} />
        )}

        {node.type === "code.javascript" && (
          <JavascriptConfigFields
            config={config}
            onUpdateConfig={updateConfig}
          />
        )}
      </div>

      {/* Footer */}
      <div className="border-t p-3 flex items-center justify-between bg-muted/20">
        <Badge variant="outline" className="font-mono text-[10px]">
          {node.type}
        </Badge>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={() => onDelete(node.id)}
        >
          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
          Xóa node
        </Button>
      </div>
    </div>
  );
}

/* ---------------- Schedule (trigger.cron) ---------------- */

function CronConfigFields({
  config,
  onUpdateConfig,
}: {
  config: Record<string, unknown>;
  onUpdateConfig: (patch: Record<string, unknown>) => void;
}) {
  const cron = typeof config.cron === "string" ? config.cron : "0 * * * *";
  const timezone =
    typeof config.timezone === "string" ? config.timezone : "Asia/Ho_Chi_Minh";

  const parts = cron.trim().split(/\s+/);
  const dailyMatch =
    parts.length === 5 &&
    /^\d+$/.test(parts[0]) &&
    /^\d+$/.test(parts[1]) &&
    parts[2] === "*" &&
    parts[3] === "*" &&
    parts[4] === "*";

  const [dailyHour, setDailyHour] = useState(dailyMatch ? parts[1] : "9");
  const [dailyMinute, setDailyMinute] = useState(dailyMatch ? parts[0] : "0");

  const applyDailyTime = (h: string, m: string) => {
    const hourNum = Math.min(23, Math.max(0, Number(h) || 0));
    const minNum = Math.min(59, Math.max(0, Number(m) || 0));
    setDailyHour(String(hourNum));
    setDailyMinute(String(minNum));
    onUpdateConfig({ cron: `${minNum} ${hourNum} * * *` });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Chọn lịch nhanh</Label>
        <div className="grid grid-cols-2 gap-1.5">
          {CRON_PRESETS.map((preset) => (
            <button
              key={preset.cron}
              type="button"
              onClick={() => onUpdateConfig({ cron: preset.cron })}
              className={`rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                cron === preset.cron
                  ? "border-primary bg-primary/10 text-primary font-medium"
                  : "hover:bg-accent"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Simple daily hour:minute picker */}
      <div className="space-y-1.5 rounded-lg border p-3 bg-muted/20">
        <Label className="text-xs">Hoặc đặt giờ chạy hàng ngày</Label>
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <span className="text-[11px] text-muted-foreground">Giờ (0-23)</span>
            <Input
              type="number"
              min={0}
              max={23}
              value={dailyHour}
              onChange={(e) => applyDailyTime(e.target.value, dailyMinute)}
              className="h-8"
            />
          </div>
          <span className="pt-4 font-bold">:</span>
          <div className="flex-1">
            <span className="text-[11px] text-muted-foreground">
              Phút (0-59)
            </span>
            <Input
              type="number"
              min={0}
              max={59}
              value={dailyMinute}
              onChange={(e) => applyDailyTime(dailyHour, e.target.value)}
              className="h-8"
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cron-expr">Biểu thức Cron (5 phần)</Label>
        <Input
          id="cron-expr"
          value={cron}
          onChange={(e) => onUpdateConfig({ cron: e.target.value })}
          placeholder="0 9 * * *"
          className="font-mono text-sm"
        />
        <p className="text-[11px] text-muted-foreground">
          Định dạng: <code>phút giờ ngày tháng thứ</code> (vd:{" "}
          <code>*/5 * * * *</code>)
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cron-tz">Múi giờ</Label>
        <select
          id="cron-tz"
          value={timezone}
          onChange={(e) => onUpdateConfig({ timezone: e.target.value })}
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {TIMEZONES.map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/* ---------------- HTTP Request (http.request) ---------------- */

function HttpConfigFields({
  config,
  onUpdateConfig,
}: {
  config: Record<string, unknown>;
  onUpdateConfig: (patch: Record<string, unknown>) => void;
}) {
  const method = typeof config.method === "string" ? config.method : "GET";
  const url = typeof config.url === "string" ? config.url : "";
  const timeoutMs =
    typeof config.timeoutMs === "number" ? config.timeoutMs : 10000;
  const failOnError =
    typeof config.failOnError === "boolean" ? config.failOnError : true;
  const headersObj =
    config.headers && typeof config.headers === "object" && !Array.isArray(config.headers)
      ? (config.headers as Record<string, string>)
      : {};
  const headerEntries = Object.entries(headersObj);

  const bodyStr =
    config.body === undefined
      ? ""
      : typeof config.body === "string"
        ? config.body
        : JSON.stringify(config.body, null, 2);

  const [newKey, setNewKey] = useState("");
  const [newVal, setNewVal] = useState("");

  const addHeader = () => {
    const k = newKey.trim();
    if (!k) return;
    onUpdateConfig({
      headers: { ...headersObj, [k]: newVal },
    });
    setNewKey("");
    setNewVal("");
  };

  const removeHeader = (key: string) => {
    const next = { ...headersObj };
    delete next[key];
    onUpdateConfig({ headers: next });
  };

  const handleBodyChange = (raw: string) => {
    if (raw.trim() === "") {
      onUpdateConfig({ body: undefined });
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      onUpdateConfig({ body: parsed });
    } catch {
      onUpdateConfig({ body: raw });
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1.5">
          <Label htmlFor="http-method">Method</Label>
          <select
            id="http-method"
            value={method}
            onChange={(e) => onUpdateConfig({ method: e.target.value })}
            className="flex h-9 w-full rounded-md border border-input bg-background px-2 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            {HTTP_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="http-timeout">Timeout (ms)</Label>
          <Input
            id="http-timeout"
            type="number"
            min={100}
            max={60000}
            value={timeoutMs}
            onChange={(e) =>
              onUpdateConfig({ timeoutMs: Number(e.target.value) || 10000 })
            }
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="http-url">URL *</Label>
        <Input
          id="http-url"
          value={url}
          onChange={(e) => onUpdateConfig({ url: e.target.value })}
          placeholder="https://api.example.com/data"
          className="font-mono text-xs"
        />
        <p className="text-[11px] text-muted-foreground">
          Hỗ trợ template <code>{"{{steps.nodeId.output.url}}"}</code>. Không
          cho phép IP nội bộ/localhost.
        </p>
      </div>

      {/* Headers */}
      <div className="space-y-2">
        <Label>Headers</Label>
        {headerEntries.length > 0 && (
          <div className="space-y-1.5">
            {headerEntries.map(([k, v]) => (
              <div key={k} className="flex items-center gap-1.5 text-xs">
                <Input
                  value={k}
                  readOnly
                  className="h-8 font-mono text-xs bg-muted/40"
                />
                <Input
                  value={String(v)}
                  onChange={(e) =>
                    onUpdateConfig({
                      headers: { ...headersObj, [k]: e.target.value },
                    })
                  }
                  className="h-8 font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 text-destructive"
                  onClick={() => removeHeader(k)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <Input
            placeholder="Header name"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            className="h-8 text-xs font-mono"
          />
          <Input
            placeholder="Value"
            value={newVal}
            onChange={(e) => setNewVal(e.target.value)}
            className="h-8 text-xs font-mono"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={addHeader}
            title="Thêm header"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Body for non-GET/HEAD */}
      {method !== "GET" && method !== "HEAD" && (
        <div className="space-y-1.5">
          <Label htmlFor="http-body">Body (JSON hoặc Text)</Label>
          <textarea
            id="http-body"
            rows={5}
            value={bodyStr}
            onChange={(e) => handleBodyChange(e.target.value)}
            placeholder={'{\n  "key": "value"\n}'}
            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-xs font-mono shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>
      )}

      <label className="flex items-center gap-2 text-xs cursor-pointer">
        <input
          type="checkbox"
          checked={failOnError}
          onChange={(e) => onUpdateConfig({ failOnError: e.target.checked })}
          className="rounded border-input"
        />
        <span>Dừng và báo lỗi nếu HTTP status &gt;= 400</span>
      </label>
    </div>
  );
}

/* ---------------- IF Condition (logic.if) ---------------- */

function IfConfigFields({
  config,
  onUpdateConfig,
}: {
  config: Record<string, unknown>;
  onUpdateConfig: (patch: Record<string, unknown>) => void;
}) {
  const operator =
    typeof config.operator === "string" ? config.operator : "equals";
  const needsRight = operator !== "isEmpty" && operator !== "isNotEmpty";

  const leftKind = detectKind(config.left);
  const rightKind = detectKind(config.right);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="if-left">Giá trị bên trái (Left)</Label>
          <select
            aria-label="Kiểu giá trị trái"
            value={leftKind}
            onChange={(e) =>
              onUpdateConfig({
                left: parseByKind(
                  toDisplayString(config.left),
                  e.target.value as ValueKind,
                ),
              })
            }
            className="h-6 rounded border border-input bg-background px-1.5 text-[11px]"
          >
            <option value="text">Text / Template</option>
            <option value="number">Số (Number)</option>
            <option value="boolean">Boolean</option>
          </select>
        </div>
        {leftKind === "boolean" ? (
          <select
            id="if-left"
            value={String(Boolean(config.left))}
            onChange={(e) =>
              onUpdateConfig({ left: e.target.value === "true" })
            }
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
          >
            <option value="true">true</option>
            <option value="false">false</option>
          </select>
        ) : (
          <Input
            id="if-left"
            type={leftKind === "number" ? "number" : "text"}
            value={toDisplayString(config.left)}
            onChange={(e) =>
              onUpdateConfig({
                left: parseByKind(e.target.value, leftKind),
              })
            }
            placeholder="{{steps.nodeId.output.status}}"
            className="font-mono text-xs"
          />
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="if-op">Toán tử so sánh</Label>
        <select
          id="if-op"
          value={operator}
          onChange={(e) => {
            const nextOp = e.target.value;
            const patch: Record<string, unknown> = { operator: nextOp };
            if (
              nextOp !== "isEmpty" &&
              nextOp !== "isNotEmpty" &&
              config.right === undefined
            ) {
              patch.right = "";
            }
            onUpdateConfig(patch);
          }}
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {IF_OPERATORS.map((op) => (
            <option key={op.value} value={op.value}>
              {op.label}
            </option>
          ))}
        </select>
      </div>

      {needsRight && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="if-right">Giá trị so sánh (Right)</Label>
            <select
              aria-label="Kiểu giá trị phải"
              value={rightKind}
              onChange={(e) =>
                onUpdateConfig({
                  right: parseByKind(
                    toDisplayString(config.right),
                    e.target.value as ValueKind,
                  ),
                })
              }
              className="h-6 rounded border border-input bg-background px-1.5 text-[11px]"
            >
              <option value="text">Text / Template</option>
              <option value="number">Số (Number)</option>
              <option value="boolean">Boolean</option>
            </select>
          </div>
          {rightKind === "boolean" ? (
            <select
              id="if-right"
              value={String(Boolean(config.right))}
              onChange={(e) =>
                onUpdateConfig({ right: e.target.value === "true" })
              }
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
            >
              <option value="true">true</option>
              <option value="false">false</option>
            </select>
          ) : (
            <Input
              id="if-right"
              type={rightKind === "number" ? "number" : "text"}
              value={toDisplayString(config.right)}
              onChange={(e) =>
                onUpdateConfig({
                  right: parseByKind(e.target.value, rightKind),
                })
              }
              placeholder="200"
              className="font-mono text-xs"
            />
          )}
        </div>
      )}

      <div className="rounded-lg border bg-muted/30 p-3 text-[11px] text-muted-foreground space-y-1">
        <p>
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 mr-1.5" />
          Chấm <strong>xanh lá</strong> phía trên là nhánh <code>true</code>
        </p>
        <p>
          <span className="inline-block h-2 w-2 rounded-full bg-red-500 mr-1.5" />
          Chấm <strong>đỏ</strong> phía dưới là nhánh <code>false</code>
        </p>
      </div>
    </div>
  );
}

/* ---------------- JavaScript Code (code.javascript) ---------------- */

const JS_SNIPPETS = [
  {
    label: "Chuyển tiếp input",
    code: "// input chứa dữ liệu từ node trước\nreturn { processed: true, input };",
  },
  {
    label: "Tính toán / Format",
    code: "const data = input?.body ?? input ?? {};\nreturn {\n  timestamp: new Date().toISOString(),\n  summary: data,\n};",
  },
];

function JavascriptConfigFields({
  config,
  onUpdateConfig,
}: {
  config: Record<string, unknown>;
  onUpdateConfig: (patch: Record<string, unknown>) => void;
}) {
  const code =
    typeof config.code === "string"
      ? config.code
      : "// input chứa dữ liệu từ node trước\nreturn { processed: true, input };";
  const timeoutMs =
    typeof config.timeoutMs === "number" ? config.timeoutMs : 2000;

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = code.slice(0, start) + "  " + code.slice(end);
      onUpdateConfig({ code: next });
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="js-code">Mã JavaScript</Label>
          <div className="flex gap-1">
            {JS_SNIPPETS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => onUpdateConfig({ code: s.code })}
                className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-accent cursor-pointer"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <textarea
          id="js-code"
          rows={11}
          value={code}
          onChange={(e) => onUpdateConfig({ code: e.target.value })}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          className="flex w-full rounded-md border border-input bg-zinc-950 text-zinc-100 px-3 py-2 text-xs font-mono leading-relaxed shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
        <p className="text-[11px] text-muted-foreground">
          Biến có sẵn: <code>input</code>, <code>JSON</code>, <code>Math</code>
          , <code>Date</code>. Dùng <code>return &#123; ... &#125;;</code> để
          trả kết quả cho node sau.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="js-timeout">Timeout (ms)</Label>
        <Input
          id="js-timeout"
          type="number"
          min={100}
          max={10000}
          value={timeoutMs}
          onChange={(e) =>
            onUpdateConfig({ timeoutMs: Number(e.target.value) || 2000 })
          }
        />
      </div>
    </div>
  );
}
