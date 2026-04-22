"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginFormData } from "@/schemas";
import { authApi } from "@/lib/api/client";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Shield, BrainCircuit, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuthStore();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      const response = await authApi.login(data);
      login(response.user, response.tokens);
      router.push("/projects");
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  return (
    <div className="min-h-screen flex auth-bg-pattern">
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center px-16 py-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/8" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-11 h-11 rounded-xl gradient-brand flex items-center justify-center shadow-lg">
              <Sparkles className="w-5.5 h-5.5 text-white" />
            </div>
            <div>
              <span className="font-bold text-xl gradient-brand-text">智审·明鉴</span>
              <p className="text-xs text-muted-foreground">AIGC Patent Compliance Review</p>
            </div>
          </div>

          <h2 className="text-3xl font-bold leading-tight mb-4">
            降低AI算法专利<br />
            <span className="gradient-brand-text">被驳回风险</span>
          </h2>
          <p className="text-muted-foreground mb-10 leading-relaxed max-w-md">
            基于双Agent协同架构，实现专利交底书智能撰写与合规审查闭环，实时对齐最新政策要求。
          </p>

          <div className="space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <BrainCircuit className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-sm mb-0.5">逆向推导专家</p>
                <p className="text-xs text-muted-foreground">上传架构图和代码，自动提取拓扑结构生成交底书</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="font-semibold text-sm mb-0.5">合规风控审查员</p>
                <p className="text-xs text-muted-foreground">五维度合规审查，实时批注风险点并对照法条</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm animate-fade-in">
          <div className="lg:hidden text-center mb-8">
            <div className="w-12 h-12 rounded-xl gradient-brand mx-auto flex items-center justify-center mb-3 shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold gradient-brand-text">智审·明鉴</h1>
            <p className="text-xs text-muted-foreground mt-1">AIGC专利合规审查系统</p>
          </div>

          <Card className="shadow-xl border-border/30">
            <CardHeader className="text-center pb-3 pt-6">
              <CardTitle className="text-lg font-semibold">欢迎登录</CardTitle>
              <CardDescription className="text-xs">登录您的账户以继续使用</CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-medium">邮箱</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@patent.com"
                    {...register("email")}
                    className="h-10 text-sm"
                  />
                  {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-xs font-medium">密码</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="输入密码"
                    {...register("password")}
                    className="h-10 text-sm"
                  />
                  {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>}
                </div>
                <Button
                  type="submit"
                  className="w-full h-10 gradient-brand text-white shadow-md hover:shadow-lg transition-all text-sm font-medium"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "登录中..." : "登录"}
                  {!isSubmitting && <ArrowRight className="w-4 h-4 ml-1" />}
                </Button>
                <p className="text-xs text-center text-muted-foreground pt-1">
                  还没有账号？<Link href="/register" className="text-primary hover:underline font-medium">注册</Link>
                </p>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
