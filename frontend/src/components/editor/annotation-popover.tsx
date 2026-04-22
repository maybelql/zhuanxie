"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Shield, BookOpen, Lightbulb, AlertTriangle, AlertCircle, Info, X } from "lucide-react";
import type { Annotation } from "@/types";

interface AnnotationPopoverProps {
  annotation: Annotation;
  position?: { x: number; y: number };
  onClose?: () => void;
  children?: React.ReactNode;
}

const RISK_CONFIG: Record<string, { icon: typeof AlertTriangle; color: string; bg: string; label: string }> = {
  "High Risk": { icon: AlertTriangle, color: "text-red-600", bg: "bg-red-50", label: "高风险" },
  "Medium Risk": { icon: AlertCircle, color: "text-yellow-600", bg: "bg-yellow-50", label: "中风险" },
  "Low Risk": { icon: Info, color: "text-blue-600", bg: "bg-blue-50", label: "低风险" },
  "Suggestion": { icon: Lightbulb, color: "text-green-600", bg: "bg-green-50", label: "建议" },
};

export function AnnotationPopover({ annotation, position, onClose, children }: AnnotationPopoverProps) {
  const riskConfig = RISK_CONFIG[annotation.type] || RISK_CONFIG["Suggestion"];
  const RiskIcon = riskConfig.icon;

  const content = (
    <>
      <div className={`${riskConfig.bg} px-4 py-3 border-b border-border/20`}>
        <div className="flex items-center gap-2">
          <RiskIcon className={`w-4 h-4 ${riskConfig.color}`} />
          <Badge variant="outline" className={`text-[10px] ${riskConfig.color} border-current/20`}>
            {riskConfig.label}
          </Badge>
          <Badge variant="secondary" className="text-[10px] ml-auto">
            {annotation.dimension}
          </Badge>
          {onClose && (
            <button onClick={onClose} className="ml-1 p-0.5 rounded hover:bg-black/5 transition-colors">
              <X className="w-3 h-3 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1">问题描述</p>
          <p className="text-sm leading-relaxed">{annotation.violation}</p>
        </div>

        {annotation.legal_reference && (
          <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/10">
            <div className="flex items-start gap-2">
              <BookOpen className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-medium text-primary mb-0.5">法条依据</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{annotation.legal_reference}</p>
              </div>
            </div>
          </div>
        )}

        {annotation.matched_case && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200/50">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-medium text-red-600 mb-0.5">相似案例</p>
                <p className="text-xs text-muted-foreground">{annotation.matched_case}</p>
              </div>
            </div>
          </div>
        )}

        {annotation.suggestion && (
          <div className="p-2.5 rounded-lg bg-green-50 border border-green-200/50">
            <div className="flex items-start gap-2">
              <Lightbulb className="w-3.5 h-3.5 text-green-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-medium text-green-700 mb-0.5">修改建议</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{annotation.suggestion}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );

  if (position) {
    return (
      <div
        className="fixed z-50 bg-popover rounded-xl shadow-xl border border-border/30 overflow-hidden max-w-[380px] animate-fade-in"
        style={{ left: position.x, top: position.y }}
      >
        {content}
      </div>
    );
  }

  return (
    <Popover>
      <PopoverTrigger>{children}</PopoverTrigger>
      <PopoverContent
        className="w-[380px] p-0 shadow-xl border-border/30"
        side="top"
        align="center"
        sideOffset={8}
      >
        {content}
      </PopoverContent>
    </Popover>
  );
}
