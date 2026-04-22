"use client";

import { AppLayout } from "@/components/layout/app-layout";
import { useAuth } from "@/hooks/use-auth";
import { projectApi, draftApi, generateApi, reviewApi, assetApi } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Upload,
  Image,
  Code,
  FileText,
  Shield,
  CheckCircle2,
  Loader2,
  Sparkles,
  Download,
  GitCompare,
  History,
  Pencil,
  Trash2,
  X,
  Check,
  Save,
  Eye,
  PenLine,
} from "lucide-react";
import { TopologyViewer } from "@/components/topology/topology-viewer";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { ComplianceDashboard } from "@/components/dashboard/compliance-dashboard";
import { useEffect, useState, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import type { Project, Draft, Annotation, TopologyData, ReviewResult, Asset, ReviewLog } from "@/types";

type WorkflowStep = "upload" | "parse" | "confirm" | "generate" | "review";

export default function ProjectDetailPage() {
  const { isLoading } = useAuth();
  const params = useParams();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [currentDraft, setCurrentDraft] = useState<Draft | null>(null);
  const [topologyData, setTopologyData] = useState<TopologyData | null>(null);
  const [confirmedTopology, setConfirmedTopology] = useState<TopologyData | null>(null);
  const [codeAnalysis, setCodeAnalysis] = useState<any>(null);
  const [techEffects, setTechEffects] = useState<string[]>([]);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
  const [reviewLogs, setReviewLogs] = useState<ReviewLog[]>([]);
  const [step, setStep] = useState<WorkflowStep>("upload");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [streamContent, setStreamContent] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [codeLanguage, setCodeLanguage] = useState("python");
  const [diffData, setDiffData] = useState<{ version_a: number; version_b: number; diff_html: string; additions: number; deletions: number } | null>(null);
  const [selectedVersions, setSelectedVersions] = useState<number[]>([]);
  const [editingNode, setEditingNode] = useState<number | null>(null);
  const [editedNodeName, setEditedNodeName] = useState("");
  const [assets, setAssets] = useState<Asset[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editorContent, setEditorContent] = useState("");
  const [activeTab, setActiveTab] = useState("upload");
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deletingAsset, setDeletingAsset] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const codeFileInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [codeFileName, setCodeFileName] = useState<string | null>(null);

  const loadProject = useCallback(async () => {
    try {
      const p = await projectApi.get(projectId);
      setProject(p);

      const d = await draftApi.list(projectId);
      setDrafts(d);
      if (d.length > 0) {
        const latest = d[0];
        setCurrentDraft(latest);
        setStreamContent(latest.content);
        if (latest.annotations && Array.isArray(latest.annotations) && latest.annotations.length > 0) {
          setAnnotations(latest.annotations as Annotation[]);
        }
      }

      const assetList = await assetApi.list(projectId);
      setAssets(assetList);
      for (const asset of assetList) {
        if (asset.type === "IMAGE" && asset.extracted_data) {
          const topo = asset.extracted_data as TopologyData;
          setTopologyData(topo);
          setConfirmedTopology(topo);
          setStep("confirm");
          break;
        }
        if (asset.type === "CODE" && asset.extracted_data) {
          setCodeAnalysis(asset.extracted_data);
        }
      }

      const logs = await reviewApi.getHistory(projectId).catch(() => [] as ReviewLog[]);
      setReviewLogs(logs);
    } catch (e) {
      console.error(e);
    }
  }, [projectId]);

  useEffect(() => {
    if (!isLoading) loadProject();
  }, [isLoading, loadProject]);

  useEffect(() => {
    if (confirmedTopology && activeTab === "upload") {
      setActiveTab("topology");
    }
  }, [confirmedTopology]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleCodeFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCodeFileName(file.name);
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      const langMap: Record<string, string> = {
        py: "python", js: "javascript", ts: "javascript", tsx: "javascript", jsx: "javascript",
        java: "java", cpp: "cpp", cc: "cpp", cxx: "cpp", c: "cpp", h: "cpp",
        go: "go", rs: "rust", rb: "ruby", php: "php", swift: "swift", kt: "kotlin",
      };
      if (langMap[ext]) setCodeLanguage(langMap[ext]);
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        setCodeInput(text);
      };
      reader.readAsText(file);
    }
  };

  const handleParseImage = async () => {
    if (!imageFile) return;
    setStep("parse");
    try {
      const result = await generateApi.parseImage(projectId, imageFile);
      setTopologyData(result.topology_data);
      setConfirmedTopology(result.topology_data);
      setStep("confirm");
      setActiveTab("topology");
    } catch (e) {
      console.error(e);
      setStep("upload");
    }
  };

  const handleAnalyzeCode = async () => {
    if (!codeInput.trim()) return;
    try {
      const result = await generateApi.analyzeCode(projectId, codeInput, codeLanguage);
      setCodeAnalysis(result.code_analysis);
    } catch (e) {
      console.error(e);
    }
  };

  const handleConfirmTopology = async () => {
    if (!confirmedTopology) return;
    try {
      if (!codeAnalysis && codeInput.trim()) {
        const result = await generateApi.analyzeCode(projectId, codeInput, codeLanguage);
        setCodeAnalysis(result.code_analysis);
      }
      const effectsResult = await generateApi.inferTechEffects(
        projectId,
        confirmedTopology,
        codeAnalysis || { modules: [], key_algorithms: [] }
      );
      setTechEffects(effectsResult.tech_effects);
      setStep("generate");
    } catch (e) {
      console.error(e);
    }
  };

  const handleGenerateDraft = async () => {
    setIsGenerating(true);
    setStreamContent("");
    try {
      await generateApi.streamDraft(
        projectId,
        confirmedTopology || { layers: [], data_flow: [] },
        codeAnalysis || { modules: [], key_algorithms: [] },
        techEffects,
        (chunk) => {
          setStreamContent((prev) => prev + chunk);
        },
        (draftId, version) => {
          setIsGenerating(false);
          loadProject();
        },
        (error) => {
          console.error(error);
          setIsGenerating(false);
        }
      );
    } catch (e) {
      console.error(e);
      setIsGenerating(false);
    }
  };

  const handleStartWriting = async () => {
    setIsGenerating(true);
    setStreamContent("");
    try {
      await generateApi.streamDraft(
        projectId,
        confirmedTopology || { layers: [], data_flow: [] },
        codeAnalysis || { modules: [], key_algorithms: [] },
        techEffects,
        (chunk) => {
          setStreamContent((prev) => prev + chunk);
        },
        (draftId, version) => {
          setIsGenerating(false);
          loadProject();
        },
        (error) => {
          console.error(error);
          setIsGenerating(false);
        }
      );
    } catch (e) {
      console.error(e);
      setIsGenerating(false);
    }
  };

  const handleReview = async () => {
    if (!currentDraft) return;
    setIsReviewing(true);
    try {
      const result = await reviewApi.submit({
        draft_id: currentDraft.id,
        mode: "batch",
      });
      setReviewResult(result);
      setAnnotations(result.annotations);
    } catch (e) {
      console.error(e);
    } finally {
      setIsReviewing(false);
    }
  };

  const handleExportPdf = async () => {
    if (!reviewResult || !currentDraft) return;
    try {
      const blob = await reviewApi.exportPdf(reviewResult.review_id, currentDraft.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `review_report_${reviewResult.review_id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDiff = async () => {
    if (selectedVersions.length !== 2) return;
    try {
      const result = await draftApi.diff(projectId, selectedVersions[0], selectedVersions[1]);
      setDiffData(result);
    } catch (e) {
      console.error(e);
    }
  };

  const handleNodeEdit = (index: number, currentName: string) => {
    setEditingNode(index);
    setEditedNodeName(currentName);
  };

  const handleNodeSave = (index: number) => {
    if (!confirmedTopology) return;
    const updated = { ...confirmedTopology };
    updated.layers = [...updated.layers];
    updated.layers[index] = { ...updated.layers[index], name: editedNodeName };
    setConfirmedTopology(updated);
    setTopologyData(updated);
    setEditingNode(null);
  };

  const handleNodeDelete = (index: number) => {
    if (!confirmedTopology) return;
    const updated = { ...confirmedTopology };
    updated.layers = updated.layers.filter((_, i) => i !== index);
    setConfirmedTopology(updated);
    setTopologyData(updated);
  };

  const handleDraftSelect = (draft: Draft) => {
    setCurrentDraft(draft);
    setStreamContent(draft.content);
    if (draft.annotations && Array.isArray(draft.annotations) && draft.annotations.length > 0) {
      setAnnotations(draft.annotations as Annotation[]);
    } else {
      setAnnotations([]);
    }
  };

  const handleSaveDraft = async () => {
    if (!currentDraft || !editorContent) return;
    setSaving(true);
    setSaved(false);
    try {
      await draftApi.update(currentDraft.id, editorContent);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    setDeletingAsset(assetId);
    try {
      await assetApi.delete(assetId);
      setAssets((prev) => prev.filter((a) => a.id !== assetId));
    } catch (e) {
      console.error(e);
    } finally {
      setDeletingAsset(null);
    }
  };

  if (isLoading || !project) {
    return <AppLayout><div className="p-8">加载中...</div></AppLayout>;
  }

  const radarData = [
    { dimension: "数据合规", score: 0, fullMark: 100 },
    { dimension: "黑盒披露", score: 0, fullMark: 100 },
    { dimension: "创造性", score: 0, fullMark: 100 },
    { dimension: "发明人合规", score: 0, fullMark: 100 },
    { dimension: "权利要求", score: 0, fullMark: 100 },
  ];

  const allAnnotations = reviewLogs.length > 0
    ? reviewLogs.flatMap((log) => (log.annotations as Annotation[]) || [])
    : annotations;

  if (allAnnotations.length > 0 || project.compliance_score) {
    const dimPenalties: Record<string, number[]> = {
      "数据合规": [], "黑盒披露": [], "创造性/进步性": [], "发明人合规": [], "权利要求": [],
    };
    allAnnotations.forEach((a: any) => {
      const dim = a.dimension || "";
      if (dimPenalties[dim] !== undefined) {
        const penalty = a.type === "High Risk" ? 25 : a.type === "Medium Risk" ? 15 : a.type === "Low Risk" ? 8 : 3;
        dimPenalties[dim].push(penalty);
      }
    });
    const dimMap: Record<string, string> = {
      "数据合规": "数据合规", "黑盒披露": "黑盒披露", "创造性/进步性": "创造性", "发明人合规": "发明人合规", "权利要求": "权利要求",
    };
    const baseScore = project.compliance_score || 0;
    radarData.forEach((d) => {
      const matchedKey = Object.keys(dimMap).find((k) => dimMap[k] === d.dimension);
      if (matchedKey && dimPenalties[matchedKey].length > 0) {
        const totalPenalty = dimPenalties[matchedKey].reduce((a, b) => a + b, 0);
        d.score = Math.max(0, 100 - totalPenalty);
      } else {
        d.score = baseScore;
      }
    });
  }

  const trendData = reviewLogs.length > 0
    ? reviewLogs
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        .map((log) => ({
          version: log.draft_version,
          score: log.score_after,
          date: new Date(log.created_at).toLocaleDateString("zh-CN"),
        }))
    : reviewResult?.trend_data?.version_history || [];

  const canStartWriting = confirmedTopology && !isGenerating && !currentDraft;

  return (
    <AppLayout>
      <div className="h-full flex flex-col">
        <div className="border-b px-6 py-3 flex items-center justify-between bg-card/50">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold">{project.title}</h1>
            <Badge variant="secondary" className="text-[10px]">
              {project.status === "DRAFTING" ? "撰写中" : project.status === "REVIEWING" ? "审查中" : project.status === "COMPLETED" ? "已完成" : project.status}
            </Badge>
            {project.compliance_score !== null && (
              <Badge
                variant={project.compliance_score >= 80 ? "default" : project.compliance_score >= 60 ? "secondary" : "destructive"}
                className="text-[10px]"
              >
                {project.compliance_score}分
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {canStartWriting && (
              <Button onClick={handleStartWriting} className="gap-1.5 gradient-brand text-white shadow-md" size="sm" disabled={isGenerating}>
                {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PenLine className="w-3.5 h-3.5" />}
                {isGenerating ? "生成中..." : "开始撰写"}
              </Button>
            )}
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setActiveTab("versions")}>
              <History className="w-3.5 h-3.5" /> 版本历史
            </Button>
            {currentDraft && (
              <Button onClick={handleSaveDraft} disabled={saving} variant="outline" size="sm" className="gap-1.5">
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : saved ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> : <Save className="w-3.5 h-3.5" />}
                {saving ? "保存中..." : saved ? "已保存" : "保存"}
              </Button>
            )}
            {currentDraft && (
              <Button onClick={handleReview} disabled={isReviewing} variant="outline" size="sm" className="gap-1.5">
                {isReviewing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Shield className="w-3.5 h-3.5" />}
                {isReviewing ? "审查中..." : "合规预审"}
              </Button>
            )}
            {(reviewResult || reviewLogs.length > 0) && (
              <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExportPdf}>
                <Download className="w-3.5 h-3.5" /> 导出PDF
              </Button>
            )}
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <div className="w-1/2 border-r flex flex-col overflow-hidden">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
              <TabsList className="mx-4 mt-3 w-auto">
                <TabsTrigger value="upload" className="gap-1.5 text-xs">
                  <Upload className="w-3.5 h-3.5" /> 资产上传
                </TabsTrigger>
                <TabsTrigger value="topology" className="gap-1.5 text-xs">
                  <Image className="w-3.5 h-3.5" /> 拓扑确认
                </TabsTrigger>
                <TabsTrigger value="dashboard" className="gap-1.5 text-xs">
                  <Shield className="w-3.5 h-3.5" /> 风险仪表盘
                </TabsTrigger>
                <TabsTrigger value="versions" className="gap-1.5 text-xs">
                  <History className="w-3.5 h-3.5" /> 版本
                </TabsTrigger>
              </TabsList>

              <TabsContent value="upload" className="flex-1 overflow-auto p-4 mt-0">
                <div className="space-y-4">
                  <Card className="border-dashed">
                    <CardContent className="p-4">
                      <div
                        className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer"
                        onClick={() => imageInputRef.current?.click()}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleDrop}
                      >
                        {imagePreview ? (
                          <div className="space-y-3">
                            <img src={imagePreview} alt="Preview" className="max-h-48 mx-auto rounded-lg shadow-md" />
                            <p className="text-sm text-muted-foreground">点击或拖拽替换图片</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="w-12 h-12 rounded-full bg-primary/10 mx-auto flex items-center justify-center">
                              <Image className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                              <p className="text-sm font-medium">拖拽上传架构图</p>
                              <p className="text-xs text-muted-foreground mt-1">支持 PNG, JPG, JPEG 格式</p>
                            </div>
                          </div>
                        )}
                        <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                      </div>
                      {imageFile && (
                        <Button onClick={handleParseImage} className="w-full mt-3 gap-2" disabled={step === "parse"}>
                          {step === "parse" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                          {step === "parse" ? "解析中..." : "解析架构图"}
                        </Button>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Code className="w-4 h-4" /> 代码输入
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <select
                            value={codeLanguage}
                            onChange={(e) => setCodeLanguage(e.target.value)}
                            className="text-sm border rounded-md px-3 py-1.5 bg-background"
                          >
                            <option value="python">Python</option>
                            <option value="javascript">JavaScript</option>
                            <option value="java">Java</option>
                            <option value="cpp">C++</option>
                            <option value="go">Go</option>
                            <option value="rust">Rust</option>
                          </select>
                          <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => codeFileInputRef.current?.click()}>
                            <Upload className="w-3.5 h-3.5" /> 上传文件
                          </Button>
                          <input
                            ref={codeFileInputRef}
                            type="file"
                            accept=".py,.js,.ts,.tsx,.jsx,.java,.cpp,.cc,.cxx,.c,.h,.go,.rs,.rb,.php,.swift,.kt,.txt"
                            className="hidden"
                            onChange={handleCodeFileUpload}
                          />
                        </div>
                        {codeFileName && (
                          <div className="flex items-center gap-2 p-2 rounded-lg bg-green-50 border border-green-200/50">
                            <FileText className="w-3.5 h-3.5 text-green-600" />
                            <span className="text-xs text-green-700 flex-1 truncate">{codeFileName}</span>
                            <button onClick={() => { setCodeFileName(null); setCodeInput(""); }} className="p-0.5 rounded hover:bg-green-100">
                              <X className="w-3 h-3 text-green-600" />
                            </button>
                          </div>
                        )}
                        <textarea
                          value={codeInput}
                          onChange={(e) => { setCodeInput(e.target.value); setCodeFileName(null); }}
                          placeholder={codeFileName ? "文件内容已加载，可在此编辑..." : "粘贴核心算法代码，或点击上方「上传文件」..."}
                          className="w-full h-40 text-sm font-mono border rounded-md p-3 bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                        <Button onClick={handleAnalyzeCode} variant="outline" className="w-full gap-2" disabled={!codeInput.trim()}>
                          <Sparkles className="w-4 h-4" /> 分析代码
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {isGenerating && (
                    <Card className="border-primary/20">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                          <span className="text-sm">正在生成专利交底书...</span>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {assets.length > 0 && (
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">已有资产</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {assets.map((asset) => (
                            <div key={asset.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 group">
                              {asset.type === "IMAGE" ? (
                                <Image className="w-4 h-4 text-blue-600" />
                              ) : (
                                <Code className="w-4 h-4 text-green-600" />
                              )}
                              <span className="text-xs flex-1 truncate">{asset.file_name}</span>
                              {asset.extracted_data && (
                                <Badge variant="secondary" className="text-[10px]">已解析</Badge>
                              )}
                              <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => { setPreviewAsset(asset); setPreviewOpen(true); }}>
                                <Eye className="w-3 h-3" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleDeleteAsset(asset.id)} disabled={deletingAsset === asset.id}>
                                {deletingAsset === asset.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3 text-red-500" />}
                              </Button>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="topology" className="flex-1 overflow-auto p-4 mt-0">
                {confirmedTopology && confirmedTopology.layers.length > 0 ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-medium">拓扑节点确认（可编辑/删除）</h3>
                      <Button onClick={handleConfirmTopology} size="sm" className="gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> 确认并生成
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {confirmedTopology.layers.map((layer, index) => (
                        <Card key={index} className="border-border/50">
                          <CardContent className="p-3 flex items-center gap-3">
                            <span className="text-xs text-muted-foreground w-6">{index + 1}</span>
                            {editingNode === index ? (
                              <>
                                <input value={editedNodeName} onChange={(e) => setEditedNodeName(e.target.value)} className="flex-1 text-sm border rounded px-2 py-1" autoFocus />
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleNodeSave(index)}><Check className="w-3.5 h-3.5 text-green-600" /></Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingNode(null)}><X className="w-3.5 h-3.5" /></Button>
                              </>
                            ) : (
                              <>
                                <span className="flex-1 text-sm font-medium">{layer.name}</span>
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleNodeEdit(index, layer.name)}><Pencil className="w-3.5 h-3.5" /></Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleNodeDelete(index)}><Trash2 className="w-3.5 h-3.5 text-red-500" /></Button>
                              </>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                    <div className="h-64 border rounded-xl overflow-hidden">
                      <TopologyViewer data={confirmedTopology} editable={true} />
                    </div>
                    {techEffects.length > 0 && (
                      <Card className="border-primary/20 bg-primary/5">
                        <CardContent className="p-4">
                          <p className="text-xs font-medium mb-2">推断的技术效果：</p>
                          <ul className="text-xs text-muted-foreground space-y-0.5">
                            {techEffects.map((e, i) => <li key={i}>• {e}</li>)}
                          </ul>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <Image className="w-10 h-10 mx-auto mb-3 opacity-50" />
                      <p className="text-sm">请先上传并解析架构图</p>
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="dashboard" className="flex-1 overflow-auto mt-0">
                <div className="p-4">
                  <ComplianceDashboard radarData={radarData} trendData={trendData} />
                </div>
              </TabsContent>

              <TabsContent value="versions" className="flex-1 overflow-auto p-4 mt-0">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium">草稿版本历史</h3>
                    {selectedVersions.length === 2 && (
                      <Button size="sm" className="gap-1.5" onClick={handleDiff}>
                        <GitCompare className="w-3.5 h-3.5" /> 对比差异
                      </Button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {drafts.map((draft) => (
                      <Card
                        key={draft.id}
                        className={`border-border/50 cursor-pointer transition-colors ${
                          selectedVersions.includes(draft.version) ? "border-primary bg-primary/5" : currentDraft?.id === draft.id ? "border-primary/30" : ""
                        }`}
                        onClick={() => {
                          if (selectedVersions.length > 0) {
                            if (selectedVersions.includes(draft.version)) {
                              setSelectedVersions(selectedVersions.filter((v) => v !== draft.version));
                            } else if (selectedVersions.length < 2) {
                              setSelectedVersions([...selectedVersions, draft.version]);
                            }
                          } else {
                            handleDraftSelect(draft);
                          }
                        }}
                      >
                        <CardContent className="p-3 flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">版本 {draft.version}</p>
                            <p className="text-xs text-muted-foreground">{new Date(draft.created_at).toLocaleString("zh-CN")}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {currentDraft?.id === draft.id && <Badge variant="default" className="text-[10px]">当前</Badge>}
                            {draft.compliance_score !== null && (
                              <Badge variant={draft.compliance_score >= 80 ? "default" : draft.compliance_score >= 60 ? "secondary" : "destructive"} className="text-[10px]">
                                {draft.compliance_score}分
                              </Badge>
                            )}
                            {selectedVersions.includes(draft.version) && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  {drafts.length > 1 && selectedVersions.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center">点击选择两个版本进行对比</p>
                  )}
                  {diffData && (
                    <Card className="border-primary/20">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">版本差异对比 (v{diffData.version_a} vs v{diffData.version_b})</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex gap-4 mb-3">
                          <span className="text-xs text-green-600">+{diffData.additions} 新增</span>
                          <span className="text-xs text-red-600">-{diffData.deletions} 删除</span>
                        </div>
                        <div className="text-xs overflow-auto max-h-96 border rounded-lg p-2" dangerouslySetInnerHTML={{ __html: diffData.diff_html }} />
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>

          <div className="w-1/2 flex flex-col overflow-hidden">
            <div className="px-4 py-2 border-b bg-card/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">专利交底书编辑器</span>
              </div>
              <div className="flex items-center gap-2">
                {currentDraft && <span className="text-xs text-muted-foreground">v{currentDraft.version}</span>}
                {annotations.length > 0 && <Badge variant="secondary" className="text-[10px]">{annotations.length} 条批注</Badge>}
              </div>
            </div>
            <div className="flex-1 overflow-auto">
              {currentDraft || streamContent ? (
                <RichTextEditor
                  content={streamContent || ""}
                  onChange={(content) => setEditorContent(content)}
                  annotations={annotations}
                />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center max-w-sm animate-fade-in">
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 mx-auto flex items-center justify-center mb-4">
                      <PenLine className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">开始撰写专利交底书</h3>
                    <p className="text-sm text-muted-foreground mb-6">
                      上传架构图和代码后，AI将自动生成专利交底书草稿
                    </p>
                    {canStartWriting ? (
                      <Button onClick={handleStartWriting} className="gap-2 gradient-brand text-white shadow-md" disabled={isGenerating}>
                        {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        {isGenerating ? "生成中..." : "AI 智能撰写"}
                      </Button>
                    ) : (
                      <Button variant="outline" className="gap-2" onClick={() => setActiveTab("upload")}>
                        <Upload className="w-4 h-4" /> 上传资产
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {previewAsset?.type === "IMAGE" ? <Image className="w-5 h-5 text-blue-600" /> : <Code className="w-5 h-5 text-green-600" />}
              {previewAsset?.file_name}
            </DialogTitle>
          </DialogHeader>
          {previewAsset && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-muted/50">
                  <p className="text-[10px] text-muted-foreground mb-1">资产类型</p>
                  <p className="text-sm font-medium">{previewAsset.type === "IMAGE" ? "架构图" : "代码"}</p>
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
