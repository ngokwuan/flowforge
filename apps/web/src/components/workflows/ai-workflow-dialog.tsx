"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Sparkles, Loader2, ArrowRight } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import {
  generateWorkflowAiApi,
  type GeneratedWorkflowResponse,
} from "@/lib/api/ai";
import {
  createWorkflowApi,
  type WorkflowDefinition,
} from "@/lib/api/workflows";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface AiWorkflowDialogProps {
  onApplyDefinition?: (def: WorkflowDefinition, suggestedName?: string) => void;
  triggerLabel?: string;
  triggerVariant?: "default" | "outline" | "secondary" | "ghost";
}

const EXAMPLES = [
  "Mỗi sáng lúc 8h gọi API lấy đơn hàng, dùng AI tóm tắt rồi gửi qua Telegram",
  "Nhận webhook, kiểm tra điều kiện và gửi email thông báo",
  "Gọi API rồi chạy code JavaScript để xử lý dữ liệu",
];

export function AiWorkflowDialog({
  onApplyDefinition,
  triggerLabel = "Tạo bằng AI",
  triggerVariant = "outline",
}: AiWorkflowDialogProps) {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [preview, setPreview] = useState<GeneratedWorkflowResponse | null>(null);

  const router = useRouter();
  const workspace = useWorkspaceStore((s) => s.current);
  const queryClient = useQueryClient();

  const generateMutation = useMutation({
    mutationFn: () => generateWorkflowAiApi(workspace!.id, prompt),
    onSuccess: (res) => {
      setPreview(res);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Không thể tạo bằng AI");
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createWorkflowApi(workspace!.id, {
        name: preview!.name,
        description: preview!.description,
        definition: preview!.definition,
      }),
    onSuccess: (workflow) => {
      queryClient.setQueryData(
        ["workflow", workspace?.id, workflow.id],
        workflow,
      );
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
      setOpen(false);
      setPreview(null);
      setPrompt("");
      toast.success("Đã tạo workflow từ AI");
      router.push(`/workflows/${workflow.id}`);
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Không thể lưu workflow AI",
      );
    },
  });

  const handleApply = () => {
    if (!preview) return;
    if (onApplyDefinition) {
      onApplyDefinition(preview.definition, preview.name);
      setOpen(false);
      setPreview(null);
      setPrompt("");
      toast.success("Đã áp dụng sơ đồ AI vào canvas");
    } else {
      createMutation.mutate();
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={triggerVariant} size={onApplyDefinition ? "sm" : "default"}>
          <Sparkles className="mr-2 h-4 w-4 text-violet-600" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-violet-600" />
            Tạo Workflow bằng AI
          </DialogTitle>
          <DialogDescription>
            Mô tả quy trình tự động hóa bằng ngôn ngữ tự nhiên. AI sẽ sinh sơ đồ
            node để bạn xem trước và chỉnh sửa.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="ai-wf-prompt">Mô tả quy trình</Label>
            <textarea
              id="ai-wf-prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ví dụ: Mỗi sáng 8h gọi API lấy dữ liệu, tóm tắt bằng AI rồi gửi Telegram..."
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setPrompt(ex)}
                  className="rounded-md border px-2 py-1 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={prompt.trim().length < 5 || generateMutation.isPending}
            onClick={() => generateMutation.mutate()}
          >
            {generateMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang sinh sơ đồ...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Sinh sơ đồ xem trước
              </>
            )}
          </Button>

          {preview && (
            <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">{preview.name}</p>
                <Badge variant="outline" className="text-[10px]">
                  {preview.provider}
                </Badge>
              </div>
              {preview.description && (
                <p className="text-xs text-muted-foreground">
                  {preview.description}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {preview.definition.nodes.map((node, idx) => (
                  <div key={node.id} className="flex items-center gap-1.5">
                    <Badge variant="secondary" className="text-[11px]">
                      {node.name} ({node.type})
                    </Badge>
                    {idx < preview.definition.nodes.length - 1 && (
                      <ArrowRight className="h-3 w-3 text-muted-foreground" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Đóng
          </Button>
          {preview && (
            <Button
              disabled={createMutation.isPending}
              onClick={handleApply}
            >
              {createMutation.isPending
                ? "Đang tạo..."
                : onApplyDefinition
                  ? "Áp dụng lên Canvas"
                  : "Tạo & Mở Editor"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
