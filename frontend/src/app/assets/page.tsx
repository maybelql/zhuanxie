"use client";

import { AppLayout } from "@/components/layout/app-layout";
import { useAuth } from "@/hooks/use-auth";
import { assetApi, projectApi } from "@/lib/api/client";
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
import {
  Database,
  Image,
  Code,
  FileText,
  Trash2,
  Search,
  FolderKanban,
  Eye,
  Loader2,
  Layers,
} from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import type { Asset, Project } from "@/types";

const TYPE_CONFIG: Record<string, { label: string; icon: typeof Image; color: string; bg: string; border: string }> = {
  IMAGE: { label: "架构图", icon: Image, color: "text-blue-600", bg: "bg-blue-500/10", border: "hover:border-blue-300" },
  CODE: { label: "代码", icon: Code, color: "text-emerald-600", bg: "bg-emerald-500/10", border: "hover:border-emerald-300" },
  PDF: { label: "PDF文档", icon: FileText, color: "text-orange-600", bg: "bg-orange-500/10", border: "hover:border-orange-300" },
  ARCHITECTURE_JSON: { label: "拓扑JSON", icon: Database, color: "text-purple-600", bg: "bg-purple-500/10", border: "hover:border-purple-300" },
};

export default function AssetsPage() {
  const { isLoading } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("ALL");
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [assetList, projectList] = await Promise.all([
        assetApi.listAll(),
        projectApi.list(),
      ]);
      setAssets(assetList);
      setProjects(projectList);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    if (!isLoading) loadData();
  }, [isLoading, loadData]);

  const handleDelete = async (assetId: string) => {
    setDeleting(assetId);
    try {
      await assetApi.delete(assetId);
      setAssets((prev) => prev.filter((a) => a.id !== assetId));
    } catch (e) {
      console.error(e);
    } finally {
      setDeleting(null);
    }
  };

  const handlePreview = (asset: Asset) => {
    setPreviewAsset(asset);
    setPreviewOpen(true);
  };

  const projectMap = Object.fromEntries(projects.map((p) => [p.id, p]));

  const filtered = assets.filter((a) => {
    const matchesSearch =
      a.file_name.toLowerCase().includes(search.toLowerCase()) ||
      (projectMap[a.project_id]?.title || "").toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === "ALL" || a.type === filterType;
    return matchesSearch && matchesType;
  });

  const typeCounts = assets.reduce(
    (acc, a) => {
      acc[a.type] = (acc[a.type] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  if (isLoading) {
    return <AppLayout><div className="p-8">加载中...</div></AppLayout>;
  }

  return (
    <AppLayout>
      <div className="p-6 max-w-6xl mx-auto animate-fade-in">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight">资产库</h1>
          <p className="text-muted-foreground text-sm mt-1">管理所有项目的上传资产，包括架构图、代码和文档</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          <Card
            className={`stat-card-gradient-primary border-border/30 shadow-sm cursor-pointer transition-all card-hover-lift ${filterType === "ALL" ? "ring-2 ring-primary/30" : ""}`}
            onClick={() => setFilterType("ALL")}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Layers className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{assets.length}</p>
                  <p className="text-[11px] text-muted-foreground">资产总数</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {Object.entries(TYPE_CONFIG).map(([type, config]) => (
            <Card
              key={type}
              className={`border-border/30 shadow-sm cursor-pointer transition-all card-hover-lift ${config.border} ${filterType === type ? "ring-2 ring-primary/30" : ""}`}
              onClick={() => setFilterType(filterType === type ? "ALL" : type)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl ${config.bg} flex items-center justify-center`}>
                    <config.icon className={`w-5 h-5 ${config.color}`} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{typeCounts[type] || 0}</p>
                    <p className="text-[11px] text-muted-foreground">{config.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="搜索资产名称或项目名称..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 rounded-2xl bg-muted/50 mx-auto flex items-center justify-center mb-4">
              <Database className="w-8 h-8 text-muted-foreground/50" />
            </div>
            <p className="text-muted-foreground text-sm mb-1">暂无资产</p>
            <p className="text-xs text-muted-foreground">在项目详情页上传架构图或代码后，资产将自动出现在此处</p>
            <Link href="/projects">
              <Button variant="outline" className="mt-4 gap-2">
                <FolderKanban className="w-4 h-4" /> 前往项目
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((asset) => {
              const config = TYPE_CONFIG[asset.type] || TYPE_CONFIG.IMAGE;
              const project = projectMap[asset.project_id];
              const IconComp = config.icon;

              return (
                <Card key={asset.id} className={`card-hover-lift border-border/30 group ${config.border}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-lg ${config.bg} flex items-center justify-center shrink-0`}>
                          <IconComp className={`w-4.5 h-4.5 ${config.color}`} />
                        </div>
                        <div className="min-w-0">
                          <CardTitle className="text-sm leading-snug truncate">{asset.file_name}</CardTitle>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            {project?.title || "未知项目"}
                          </p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-[10px] shrink-0">
                        {config.label}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {asset.extracted_data && (
                      <div className="mb-3 p-2 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground">
                          已提取 {(asset.extracted_data as any).layers?.length || 0} 个拓扑节点
                        </p>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">
                        {new Date(asset.created_at).toLocaleString("zh-CN")}
                      </p>
                      <div className="flex items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => handlePreview(asset)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <Link href={`/projects/${asset.project_id}`}>
                          <Button variant="ghost" size="icon" className="h-7 w-7">
                            <FolderKanban className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => handleDelete(asset.id)}
                          disabled={deleting === asset.id}
                        >
                          {deleting === asset.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {previewAsset && (() => {
                const config = TYPE_CONFIG[previewAsset.type] || TYPE_CONFIG.IMAGE;
                const IconComp = config.icon;
                return <IconComp className={`w-5 h-5 ${config.color}`} />;
              })()}
              {previewAsset?.file_name}
            </DialogTitle>
          </DialogHeader>
          {previewAsset && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-muted/50">
                  <p className="text-[10px] text-muted-foreground mb-1">资产类型</p>
                  <p className="text-sm font-medium">{TYPE_CONFIG[previewAsset.type]?.label || previewAsset.type}</p>
                </div>
                <div className="p-3 rounded-xl bg-muted/50">
                  <p className="text-[10px] text-muted-foreground mb-1">所属项目</p>
                  <Link href={`/projects/${previewAsset.project_id}`} onClick={() => setPreviewOpen(false)}>
                    <p className="text-sm font-medium text-primary hover:underline">
                      {projectMap[previewAsset.project_id]?.title || "未知项目"}
                    </p>
                  </Link>
                </div>
                <div className="p-3 rounded-xl bg-muted/50">
                  <p className="text-[10px] text-muted-foreground mb-1">存储路径</p>
                  <p className="text-xs font-mono">{previewAsset.file_path}</p>
                </div>
                <div className="p-3 rounded-xl bg-muted/50">
                  <p className="text-[10px] text-muted-foreground mb-1">创建时间</p>
                  <p className="text-sm">{new Date(previewAsset.created_at).toLocaleString("zh-CN")}</p>
                </div>
              </div>

              {previewAsset.extracted_data && (
                <div>
                  <p className="text-sm font-medium mb-2">提取数据</p>
                  <pre className="text-xs bg-muted/50 rounded-xl p-3 overflow-auto max-h-64 border border-border/30">
                    {JSON.stringify(previewAsset.extracted_data, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
