"use client";

import { useState } from "react";
import {
  Zap,
  Globe,
  GitBranch,
  Code,
  Clock,
  Webhook,
  SlidersHorizontal,
  Send,
  Mail,
  Sparkles,
  Search,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface NodeTemplate {
  type: string;
  name: string;
  description: string;
  group: string;
  icon: LucideIcon;
  color: string;
}

const TEMPLATES: NodeTemplate[] = [
  {
    type: "trigger.manual",
    name: "Manual Trigger",
    description: "Chạy thủ công khi nhấn nút",
    group: "Trigger",
    icon: Zap,
    color: "text-emerald-600",
  },
  {
    type: "trigger.cron",
    name: "Schedule",
    description: "Đặt lịch chạy tự động (Cron)",
    group: "Trigger",
    icon: Clock,
    color: "text-emerald-600",
  },
  {
    type: "trigger.webhook",
    name: "Webhook",
    description: "Kích hoạt qua HTTP request",
    group: "Trigger",
    icon: Webhook,
    color: "text-emerald-600",
  },
  {
    type: "http.request",
    name: "HTTP Request",
    description: "Gọi API bên ngoài",
    group: "Integration",
    icon: Globe,
    color: "text-blue-600",
  },
  {
    type: "telegram.send",
    name: "Telegram Send",
    description: "Gửi tin nhắn qua Telegram Bot",
    group: "Integration",
    icon: Send,
    color: "text-sky-600",
  },
  {
    type: "email.send",
    name: "Send Email",
    description: "Gửi email thông báo",
    group: "Integration",
    icon: Mail,
    color: "text-pink-600",
  },
  {
    type: "logic.if",
    name: "IF Condition",
    description: "Rẽ nhánh điều kiện true / false",
    group: "Logic",
    icon: GitBranch,
    color: "text-amber-600",
  },
  {
    type: "logic.transform",
    name: "Transform Data",
    description: "Trích xuất & biến đổi JSON",
    group: "Logic",
    icon: SlidersHorizontal,
    color: "text-amber-600",
  },
  {
    type: "code.javascript",
    name: "JavaScript",
    description: "Viết code JS xử lý dữ liệu",
    group: "Logic",
    icon: Code,
    color: "text-purple-600",
  },
  {
    type: "ai.run",
    name: "AI Assistant",
    description: "Tóm tắt, phân loại, trích xuất JSON",
    group: "AI",
    icon: Sparkles,
    color: "text-violet-600",
  },
];

interface AddNodePanelProps {
  onAdd: (type: string, name: string) => void;
}

export function AddNodePanel({ onAdd }: AddNodePanelProps) {
  const [search, setSearch] = useState("");

  const filtered = TEMPLATES.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.type.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase()),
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
                      "group flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors",
                      "hover:bg-accent text-left cursor-pointer",
                    )}
                    onClick={() => onAdd(template.type, template.name)}
                  >
                    <template.icon
                      className={cn("h-4 w-4 shrink-0", template.color)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium leading-tight">
                        {template.name}
                      </p>
                      <p className="truncate text-[10px] text-muted-foreground">
                        {template.description}
                      </p>
                    </div>
                    <Plus className="ml-auto h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100" />
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
