"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import {
  FolderKanban,
  LayoutDashboard,
  Database,
  Settings,
  LogOut,
  Sparkles,
  Shield,
  PenLine,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_SECTIONS = [
  {
    label: "工作区",
    items: [
      { href: "/projects", label: "项目列表", icon: FolderKanban },
      { href: "/dashboard", label: "合规仪表盘", icon: LayoutDashboard },
      { href: "/assets", label: "资产库", icon: Database },
    ],
  },
  {
    label: "系统",
    items: [
      { href: "/settings", label: "合规设置", icon: Settings },
    ],
  },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, isAuthenticated } = useAuthStore();
  const pathname = usePathname();

  if (!isAuthenticated) {
    return (
      <TooltipProvider>
        <div className="min-h-screen flex flex-col">{children}</div>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <div className="min-h-screen flex">
        <aside className="w-[260px] border-r bg-sidebar flex flex-col shrink-0">
          <div className="p-5 border-b">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-xl gradient-brand flex items-center justify-center shadow-md group-hover:shadow-lg transition-shadow">
                <Sparkles className="w-4.5 h-4.5 text-white" />
              </div>
              <div>
                <span className="font-bold text-[15px] gradient-brand-text tracking-tight">智审·明鉴</span>
                <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">AIGC专利合规审查系统</p>
              </div>
            </Link>
          </div>

          <nav className="flex-1 p-3 space-y-6 overflow-y-auto">
            {NAV_SECTIONS.map((section) => (
              <div key={section.label}>
                <p className="px-3 mb-1.5 text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider">
                  {section.label}
                </p>
                <div className="space-y-0.5">
                  {section.items.map((item) => {
                    const isActive = pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-all duration-200 group",
                          isActive
                            ? "sidebar-active-indicator bg-primary/8 text-primary font-medium"
                            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                        )}
                      >
                        <item.icon className={cn("w-[18px] h-[18px] shrink-0", isActive ? "text-primary" : "text-muted-foreground/70 group-hover:text-foreground")} />
                        <span className="flex-1">{item.label}</span>
                        {isActive && <ChevronRight className="w-3 h-3 text-primary/50" />}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="p-3 border-t">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-muted/30">
              <Avatar className="h-9 w-9 ring-2 ring-primary/10">
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                  {user?.name?.[0] || user?.email?.[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user?.name || "用户"}</p>
                <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger className="relative h-7 w-7 rounded-lg inline-flex items-center justify-center hover:bg-accent transition-colors">
                  <Settings className="h-3.5 w-3.5 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                    <LogOut className="w-4 h-4 mr-2" />
                    退出登录
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-auto bg-background">
          {children}
        </main>
      </div>
    </TooltipProvider>
  );
}
