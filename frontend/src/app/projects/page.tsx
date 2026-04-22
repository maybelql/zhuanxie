"use client";

import { AppLayout } from "@/components/layout/app-layout";
import { useAuth } from "@/hooks/use-auth";
import { projectApi } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Project } from "@/types";
import { Plus, Search, FolderKanban, ArrowRight, PenLine, Shield, CheckCircle2, Archive } from "lucide-react";

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: typeof PenLine; color: string }> = {
  DRAFTING: { label: "撰写中", variant: "secondary", icon: PenLine, color: "text-yellow-600" },
  REVIEWING: { label: "审查中", variant: "default", icon: Shield, color: "text-primary" },
  COMPLETED: { label: "已完成", variant: "outline", icon: CheckCircle2, color: "text-green-600" },
  ARCHIVED: { label: "已归档", variant: "destructive", icon: Archive, color: "text-muted-foreground" },
};

export default function ProjectsPage() {
  const { isLoading } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      projectApi.list().then(setProjects).catch(console.error);
    }
  }, [isLoading]);

  const filtered = projects.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const project = await projectApi.create({ title: newTitle.trim() });
      setProjects((prev) => [project, ...prev]);
      setNewTitle("");
      setDialogOpen(false);
    } catch (e) {
      console.error(e);
    } finally {
      setCreating(false);
    }
  };

  if (isLoading) {
    return <AppLayout><div className="p-8">加载中...</div></AppLayout>;
  }

  return (
    <AppLayout>
      <div className="p-6 max-w-6xl mx-auto animate-fade-in">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">项目管理</h1>
            <p className="text-muted-foreground text-sm mt-1">管理您的专利交底书项目</p>
          </div>
          <Button
            className="gap-2 shadow-md hover:shadow-lg transition-all gradient-brand text-white"
            onClick={() => setDialogOpen(true)}
          >
            <Plus className="w-4 h-4" />
            新建项目
          </Button>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>新建专利项目</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <Input
                placeholder="输入项目标题"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
              <Button onClick={handleCreate} disabled={creating || !newTitle.trim()} className="w-full gradient-brand text-white">
                {creating ? "创建中..." : "创建项目"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="搜索项目..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-10"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 rounded-2xl bg-muted/50 mx-auto flex items-center justify-center mb-4">
              <FolderKanban className="w-8 h-8 text-muted-foreground/50" />
            </div>
            <p className="text-muted-foreground text-sm">暂无项目，点击上方按钮创建</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((project) => {
              const statusInfo = STATUS_MAP[project.status] || STATUS_MAP.DRAFTING;
              const StatusIcon = statusInfo.icon;
              return (
                <Link key={project.id} href={`/projects/${project.id}`}>
                  <Card className="card-hover-lift cursor-pointer group border-border/40 hover:border-primary/20">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-[15px] leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                          {project.title}
                        </CardTitle>
                        <Badge variant={statusInfo.variant} className="shrink-0 text-[10px] gap-1">
                          <StatusIcon className="w-3 h-3" />
                          {statusInfo.label}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {project.compliance_score !== null && project.compliance_score !== undefined && (
                        <div className="flex items-center gap-2.5 mb-3">
                          <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-700 ${
                                project.compliance_score >= 80
                                  ? "bg-green-500"
                                  : project.compliance_score >= 60
                                  ? "bg-yellow-500"
                                  : "bg-red-500"
                              }`}
                              style={{ width: `${project.compliance_score}%` }}
                            />
                          </div>
                          <span className={`text-xs font-semibold ${
                            project.compliance_score >= 80
                              ? "text-green-600"
                              : project.compliance_score >= 60
                              ? "text-yellow-600"
                              : "text-red-600"
                          }`}>
                            {project.compliance_score}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">
                          更新于 {new Date(project.updated_at).toLocaleDateString("zh-CN")}
                        </p>
                        <ArrowRight className="w-4 h-4 text-muted-foreground/50 opacity-0 group-hover:opacity-100 group-hover:text-primary transition-all" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
