"use client";

import { AppLayout } from "@/components/layout/app-layout";
import { useAuth } from "@/hooks/use-auth";
import { settingsApi } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Settings, Shield, Cpu, BookOpen, Trash2, CheckCircle2,
  Loader2, RefreshCw, AlertTriangle, Zap, Save,
} from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import type { ReviewDimension } from "@/types";

export default function SettingsPage() {
  const { isLoading } = useAuth();
  const [dimensions, setDimensions] = useState<ReviewDimension[]>([]);
  const [modelConfig, setModelConfig] = useState({ vision_model: "", text_model: "", base_url: "", api_key: "" });
  const [reviewMode, setReviewMode] = useState({ default_mode: "batch", auto_review_on_save: false, review_timeout_seconds: 120 });
  const [cacheStats, setCacheStats] = useState<{ total_entries: number; keys: string[] } | null>(null);
  const [clearing, setClearing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingModels, setSavingModels] = useState(false);
  const [savingMode, setSavingMode] = useState(false);
  const [savedModels, setSavedModels] = useState(false);
  const [savedMode, setSavedMode] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const [dims, models, mode, cache] = await Promise.all([
        settingsApi.getDimensions(), settingsApi.getModels(), settingsApi.getReviewMode(), settingsApi.getCacheStats(),
      ]);
      setDimensions(dims.dimensions);
      setModelConfig({ vision_model: models.vision_model, text_model: models.text_model, base_url: models.base_url, api_key: models.api_key });
      setReviewMode({ default_mode: mode.default_mode, auto_review_on_save: mode.auto_review_on_save, review_timeout_seconds: mode.review_timeout_seconds });
      setCacheStats(cache);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }, []);

  useEffect(() => { if (!isLoading) loadSettings(); }, [isLoading, loadSettings]);

  const handleClearCache = async () => {
    setClearing(true);
    try { await settingsApi.clearCache(); setCacheStats({ total_entries: 0, keys: [] }); } catch (e) { console.error(e); } finally { setClearing(false); }
  };

  const handleRefreshCache = async () => {
    try { const cache = await settingsApi.getCacheStats(); setCacheStats(cache); } catch (e) { console.error(e); }
  };

  const handleSaveModels = async () => {
    setSavingModels(true); setSavedModels(false);
    try { await settingsApi.updateModels(modelConfig); setSavedModels(true); setTimeout(() => setSavedModels(false), 2000); } catch (e) { console.error(e); } finally { setSavingModels(false); }
  };

  const handleSaveReviewMode = async () => {
    setSavingMode(true); setSavedMode(false);
    try { await settingsApi.updateReviewMode(reviewMode); setSavedMode(true); setTimeout(() => setSavedMode(false), 2000); } catch (e) { console.error(e); } finally { setSavingMode(false); }
  };

  const toggleDimension = (key: string) => {
    setDimensions((prev) => prev.map((d) => (d.key === key ? { ...d, enabled: !d.enabled } : d)));
  };

  if (isLoading || loading) return <AppLayout><div className="p-8">加载中...</div></AppLayout>;

  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto animate-fade-in">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">合规设置</h1>
          <p className="text-muted-foreground text-sm mt-1">配置审查维度、模型参数和系统缓存</p>
        </div>

        <div className="space-y-6">
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                审查维度配置
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                点击维度卡片可启用/禁用对应审查维度。
              </p>
              <div className="space-y-3">
                {dimensions.map((dim) => (
                  <div
                    key={dim.key}
                    className={`flex items-start gap-4 p-4 rounded-xl border transition-all cursor-pointer ${
                      dim.enabled ? "border-primary/20 bg-primary/[0.02] hover:border-primary/30" : "border-border/30 opacity-60"
                    }`}
                    onClick={() => toggleDimension(dim.key)}
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 text-white font-bold text-sm ${
                      dim.enabled ? "gradient-brand" : "bg-muted"
                    }`}>
                      {dim.key}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-semibold">{dim.label}</h4>
                        <Badge variant={dim.enabled ? "default" : "secondary"} className="text-[10px]">
                          {dim.enabled ? "已启用" : "已禁用"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">{dim.description}</p>
                      <div className="flex items-start gap-1.5 p-2 rounded-lg bg-muted/50">
                        <BookOpen className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">政策依据：</span>{dim.policy_reference}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Cpu className="w-5 h-5 text-primary" />
                AI模型配置
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                配置系统使用的AI模型，用于架构图解析、代码分析和合规审查推理。
              </p>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-blue-600" /> 视觉模型
                    </Label>
                    <Input
                      value={modelConfig.vision_model}
                      onChange={(e) => setModelConfig({ ...modelConfig, vision_model: e.target.value })}
                      placeholder="Qwen/Qwen3.5-397B-A17B"
                      className="text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">用于架构图解析</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-green-600" /> 文本模型
                    </Label>
                    <Input
                      value={modelConfig.text_model}
                      onChange={(e) => setModelConfig({ ...modelConfig, text_model: e.target.value })}
                      placeholder="Pro/deepseek-ai/DeepSeek-V3.2"
                      className="text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">用于代码分析/合规审查</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-medium">API端点</Label>
                  <Input
                    value={modelConfig.base_url}
                    onChange={(e) => setModelConfig({ ...modelConfig, base_url: e.target.value })}
                    placeholder="https://api.siliconflow.cn/v1"
                    className="text-xs font-mono"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-medium">API Key</Label>
                  <Input
                    type="password"
                    value={modelConfig.api_key}
                    onChange={(e) => setModelConfig({ ...modelConfig, api_key: e.target.value })}
                    placeholder="sk-xxxxxxxxxxxxxxxx"
                    className="text-xs font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">用于调用AI模型的密钥，将安全存储在服务端</p>
                </div>

                <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <p className="text-xs text-muted-foreground">
                      修改模型配置后需点击保存生效。请确保模型名称和API端点正确，否则调用将失败。
                    </p>
                  </div>
                </div>

                <Button onClick={handleSaveModels} disabled={savingModels} className="gap-2">
                  {savingModels ? <Loader2 className="w-4 h-4 animate-spin" /> : savedModels ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  {savingModels ? "保存中..." : savedModels ? "已保存" : "保存模型配置"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" />
                审查模式设置
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium">默认审查模式</Label>
                  <select
                    value={reviewMode.default_mode}
                    onChange={(e) => setReviewMode({ ...reviewMode, default_mode: e.target.value })}
                    className="w-full text-sm border rounded-md px-3 py-2 bg-background"
                  >
                    <option value="batch">批量审查</option>
                    <option value="realtime">实时审查</option>
                    <option value="incremental">增量审查</option>
                  </select>
                  <p className="text-[10px] text-muted-foreground">
                    实时审查适用于短文本逐段检查；批量审查适用于完整专利说明书；增量审查仅审查修改部分。
                  </p>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl border border-border/50">
                  <div>
                    <p className="text-sm font-medium">保存时自动审查</p>
                    <p className="text-xs text-muted-foreground">保存草稿时自动触发合规审查</p>
                  </div>
                  <button
                    onClick={() => setReviewMode({ ...reviewMode, auto_review_on_save: !reviewMode.auto_review_on_save })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      reviewMode.auto_review_on_save ? "bg-primary" : "bg-muted"
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      reviewMode.auto_review_on_save ? "translate-x-6" : "translate-x-1"
                    }`} />
                  </button>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-medium">审查超时时间（秒）</Label>
                  <Input
                    type="number"
                    value={reviewMode.review_timeout_seconds}
                    onChange={(e) => setReviewMode({ ...reviewMode, review_timeout_seconds: parseInt(e.target.value) || 120 })}
                    min={30}
                    max={600}
                    className="text-sm"
                  />
                </div>

                <Button onClick={handleSaveReviewMode} disabled={savingMode} className="gap-2">
                  {savingMode ? <Loader2 className="w-4 h-4 animate-spin" /> : savedMode ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  {savingMode ? "保存中..." : savedMode ? "已保存" : "保存审查模式"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-primary" />
                语义缓存管理
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                语义缓存层对相似架构图的解析结果进行缓存，避免重复调用AI模型。
              </p>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="p-3 rounded-xl border border-border/50">
                  <p className="text-xs text-muted-foreground mb-1">缓存条目数</p>
                  <p className="text-2xl font-bold">{cacheStats?.total_entries || 0}</p>
                </div>
                <div className="p-3 rounded-xl border border-border/50">
                  <p className="text-xs text-muted-foreground mb-1">缓存键列表</p>
                  <div className="space-y-0.5 max-h-16 overflow-auto">
                    {(cacheStats?.keys || []).length > 0 ? (
                      cacheStats!.keys.map((key) => (
                        <code key={key} className="text-[10px] block text-muted-foreground">{key}</code>
                      ))
                    ) : (
                      <p className="text-xs text-muted-foreground">暂无缓存</p>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button variant="outline" size="sm" className="gap-1.5" onClick={handleRefreshCache}>
                  <RefreshCw className="w-3.5 h-3.5" /> 刷新状态
                </Button>
                <Button variant="destructive" size="sm" className="gap-1.5" onClick={handleClearCache} disabled={clearing || (cacheStats?.total_entries || 0) === 0}>
                  {clearing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  {clearing ? "清除中..." : "清除缓存"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                系统信息
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl border border-border/50 text-center">
                  <p className="text-xs text-muted-foreground mb-1">系统名称</p>
                  <p className="text-sm font-medium">智审·明鉴</p>
                </div>
                <div className="p-3 rounded-xl border border-border/50 text-center">
                  <p className="text-xs text-muted-foreground mb-1">版本</p>
                  <p className="text-sm font-medium">v0.1.0</p>
                </div>
                <div className="p-3 rounded-xl border border-border/50 text-center">
                  <p className="text-xs text-muted-foreground mb-1">AI编排</p>
                  <p className="text-sm font-medium">LangGraph</p>
                </div>
                <div className="p-3 rounded-xl border border-border/50 text-center">
                  <p className="text-xs text-muted-foreground mb-1">可观测性</p>
                  <p className="text-sm font-medium">OpenTelemetry</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
