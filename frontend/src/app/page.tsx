"use client";

import { AppLayout } from "@/components/layout/app-layout";
import { useAuthStore } from "@/stores/auth-store";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sparkles,
  Shield,
  GitBranch,
  ArrowRight,
  FileSearch,
  BrainCircuit,
  Scale,
} from "lucide-react";

export default function HomePage() {
  const { isAuthenticated } = useAuthStore();

  return (
    <AppLayout>
      <div className="min-h-full">
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10" />
          <div className="relative container mx-auto px-6 py-20">
            <div className="max-w-3xl mx-auto text-center animate-fade-in">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
                <Sparkles className="w-4 h-4" />
                AIGC驱动的专利合规审查
              </div>
              <h1 className="text-5xl font-bold tracking-tight mb-4">
                <span className="gradient-brand-text">智审·明鉴</span>
              </h1>
              <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
                降低AI算法专利被驳回风险，缩短专利交底书撰写时间，
                <br />
                提供实时对齐最新政策的合规审查能力
              </p>
              {!isAuthenticated ? (
                <div className="flex items-center justify-center gap-4">
                  <Link href="/login">
                    <Button size="lg" className="gap-2 gradient-brand text-white shadow-lg hover:shadow-xl transition-shadow">
                      开始使用 <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              ) : (
                <Link href="/projects">
                  <Button size="lg" className="gap-2 gradient-brand text-white shadow-lg hover:shadow-xl transition-shadow">
                    进入工作台 <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="container mx-auto px-6 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <Card className="group hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border-border/50 animate-fade-in">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <BrainCircuit className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">逆向推导专家</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  上传模型架构图和代码，自动提取拓扑结构，生成专利交底书草稿
                </p>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border-border/50 animate-fade-in" style={{ animationDelay: "0.1s" }}>
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center mb-4 group-hover:bg-green-500/20 transition-colors">
                  <Shield className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="font-semibold text-lg mb-2">合规风控审查员</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  多维度合规审查，实时批注风险点，对照法条给出修改建议
                </p>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border-border/50 animate-fade-in" style={{ animationDelay: "0.2s" }}>
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center mb-4 group-hover:bg-purple-500/20 transition-colors">
                  <GitBranch className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-semibold text-lg mb-2">双Agent协同</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  撰写→审查闭环，迭代优化追踪，合规得分持续提升
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="container mx-auto px-6 pb-16">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-xl font-bold text-center mb-8">工作流程</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { icon: FileSearch, label: "上传资产", desc: "上传架构图和代码" },
                { icon: BrainCircuit, label: "AI解析", desc: "Vision+Code双路分析" },
                { icon: Scale, label: "合规审查", desc: "五维度风险标注" },
                { icon: Sparkles, label: "迭代优化", desc: "撰写→审查闭环" },
              ].map((step, i) => (
                <div key={i} className="flex flex-col items-center text-center">
                  <div className="w-10 h-10 rounded-full gradient-brand flex items-center justify-center text-white font-bold text-sm mb-2 shadow-md">
                    {i + 1}
                  </div>
                  <step.icon className="w-5 h-5 text-primary mb-1" />
                  <p className="font-medium text-sm">{step.label}</p>
                  <p className="text-xs text-muted-foreground">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
