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
      queryClient.setQueryData(["workflow", workspace?.id, workflow.id], workflow);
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
