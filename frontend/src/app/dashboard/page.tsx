"use client";

import { AppLayout } from "@/components/layout/app-layout";
import { useAuth } from "@/hooks/use-auth";
import { ComplianceDashboard } from "@/components/dashboard/compliance-dashboard";
import { projectApi, reviewApi } from "@/lib/api/client";
import { useEffect, useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { FolderKanban, Shield, TrendingUp, AlertTriangle, Clock, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import type { Project, ReviewLog, Annotation } from "@/types";

export default function DashboardPage() {
  const { isLoading } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [allReviewLogs, setAllReviewLogs] = useState<ReviewLog[]>([]);
  const [radarData, setRadarData] = useState([
    { dimension: "数据合规", score: 0, fullMark: 100 },
    { dimension: "黑盒披露", score: 0, fullMark: 100 },
    { dimension: "创造性", score: 0, fullMark: 100 },
    { dimension: "发明人合规", score: 0, fullMark: 100 },
    { dimension: "权利要求", score: 0, fullMark: 100 },
  ]);
  const [trendData, setTrendData] = useState<{ version: number; score: number; date: string }[]>([]);

  const loadData = useCallback(async () => {
    try {
      const projectList = await projectApi.list();
      setProjects(projectList);

      const logPromises = projectList.map((p) =>
        reviewApi.getHistory(p.id).catch(() => [] as ReviewLog[])
      );
      const logResults = await Promise.all(logPromises);
      const allLogs = logResults.flat().sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      setAllReviewLogs(allLogs);

      if (allLogs.length > 0) {
        const trend = allLogs.map((log) => ({
          version: log.draft_version,
          score: log.score_after,
          date: new Date(log.created_at).toLocaleDateString("zh-CN"),
        }));
        setTrendData(trend);

        const dimPenalties: Record<string, number[]> = {
          "数据合规": [],
          "黑盒披露": [],
          "创造性/进步性": [],
          "发明人合规": [],
          "权利要求": [],
        };
        allLogs.forEach((log) => {
          if (log.annotations && Array.isArray(log.annotations)) {
            (log.annotations as Annotation[]).forEach((a: any) => {
              const dim = a.dimension || "";
              if (dimPenalties[dim] !== undefined) {
                const penalty = a.type === "High Risk" ? 25 : a.type === "Medium Risk" ? 15 : a.type === "Low Risk" ? 8 : 3;
                dimPenalties[dim].push(penalty);
              }
            });
          }
        });

        const dimMap: Record<string, string> = {
          "数据合规": "数据合规",
          "黑盒披露": "黑盒披露",
          "创造性/进步性": "创造性",
          "发明人合规": "发明人合规",
          "权利要求": "权利要求",
        };

        const latestScore = allLogs[allLogs.length - 1].score_after;

        setRadarData((prev) =>
          prev.map((d) => {
            const matchedKey = Object.keys(dimMap).find((k) => dimMap[k] === d.dimension);
            if (matchedKey && dimPenalties[matchedKey].length > 0) {
              const totalPenalty = dimPenalties[matchedKey].reduce((a, b) => a + b, 0);
              return { ...d, score: Math.max(0, 100 - totalPenalty) };
            }
            return { ...d, score: latestScore };
          })
        );
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    if (!isLoading) loadData();
  }, [isLoading, loadData]);

  if (isLoading) {
    return <AppLayout><div className="p-8">加载中...</div></AppLayout>;
  }

  const avgScore = projects.length > 0
    ? Math.round(
        projects
          .filter((p) => p.compliance_score !== null)
          .reduce((sum, p) => sum + (p.compliance_score || 0), 0) /
        Math.max(1, projects.filter((p) => p.compliance_score !== null).length)
      )
    : 0;

  const totalReviews = allReviewLogs.length;
  const completedCount = projects.filter((p) => p.status === "COMPLETED").length;
  const reviewingCount = projects.filter((p) => p.status === "REVIEWING").length;
  const highRiskCount = projects.filter((p) => p.compliance_score !== null && p.compliance_score < 60).length;

  return (
    <AppLayout>
      <div className="p-6 max-w-6xl mx-auto animate-fade-in">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight">合规风险仪表盘</h1>
          <p className="text-muted-foreground text-sm mt-1">全局合规风险概览与趋势追踪</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          <Card className="stat-card-gradient-primary border-border/30 shadow-sm card-hover-lift">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <FolderKanban className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{projects.length}</p>
                  <p className="text-[11px] text-muted-foreground">项目总数</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card-gradient-green border-border/30 shadow-sm card-hover-lift">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{completedCount}</p>
                  <p className="text-[11px] text-muted-foreground">已完成</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card-gradient-yellow border-border/30 shadow-sm card-hover-lift">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-yellow-500/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{reviewingCount}</p>
                  <p className="text-[11px] text-muted-foreground">审查中</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card-gradient-red border-border/30 shadow-sm card-hover-lift">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{highRiskCount}</p>
                  <p className="text-[11px] text-muted-foreground">高风险</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card-gradient-blue border-border/30 shadow-sm card-hover-lift">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{totalReviews}</p>
                  <p className="text-[11px] text-muted-foreground">审查次数</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {projects.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-semibold mb-3 text-muted-foreground">项目合规概览</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {projects.slice(0, 3).map((project) => (
                <Link key={project.id} href={`/projects/${project.id}`}>
                  <Card className="card-hover-lift border-border/30 cursor-pointer group">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm font-medium truncate flex-1 mr-2 group-hover:text-primary transition-colors">{project.title}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          project.compliance_score !== null && project.compliance_score >= 80
                            ? "bg-green-100 text-green-700"
                            : project.compliance_score !== null && project.compliance_score >= 60
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-red-100 text-red-700"
                        }`}>
                          {project.compliance_score !== null ? `${project.compliance_score}分` : "未审查"}
                        </span>
                      </div>
                      {project.compliance_score !== null && (
                        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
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
                      )}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}

        <ComplianceDashboard radarData={radarData} trendData={trendData} />
      </div>
    </AppLayout>
  );
}
