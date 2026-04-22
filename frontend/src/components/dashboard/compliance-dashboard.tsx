"use client";

import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Area,
  AreaChart,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, TrendingUp } from "lucide-react";

interface RadarItem {
  dimension: string;
  score: number;
  fullMark: number;
}

interface TrendItem {
  version: number;
  score: number;
  date: string;
}

interface ComplianceDashboardProps {
  radarData: RadarItem[];
  trendData: TrendItem[];
}

export function ComplianceDashboard({ radarData, trendData }: ComplianceDashboardProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="border-border/30 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            合规维度雷达图
          </CardTitle>
        </CardHeader>
        <CardContent>
          {radarData.some((d) => d.score > 0) ? (
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke="oklch(0.91 0.01 265)" strokeDasharray="3 3" />
                <PolarAngleAxis
                  dataKey="dimension"
                  tick={{ fontSize: 11, fill: "oklch(0.5 0.02 265)" }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fontSize: 9, fill: "oklch(0.6 0 0)" }}
                  axisLine={false}
                />
                <Radar
                  name="合规得分"
                  dataKey="score"
                  stroke="oklch(0.55 0.2 265)"
                  fill="oklch(0.55 0.2 265)"
                  fillOpacity={0.15}
                  strokeWidth={2}
                  dot={{ r: 3, fill: "oklch(0.55 0.2 265)", fillOpacity: 1 }}
                />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
              暂无审查数据
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/30 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            审查历史趋势
          </CardTitle>
        </CardHeader>
        <CardContent>
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="oklch(0.55 0.2 265)" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="oklch(0.55 0.2 265)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.91 0.01 265)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "oklch(0.5 0 0)" }}
                  axisLine={{ stroke: "oklch(0.91 0.01 265)" }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: "oklch(0.5 0 0)" }}
                  axisLine={{ stroke: "oklch(0.91 0.01 265)" }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "oklch(1 0 0)",
                    border: "1px solid oklch(0.91 0.01 265)",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxShadow: "0 4px 12px oklch(0 0 0 / 0.08)",
                  }}
                  formatter={(value: any) => [`${value}分`, "合规得分"]}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="oklch(0.55 0.2 265)"
                  strokeWidth={2.5}
                  fill="url(#scoreGradient)"
                  dot={{ r: 4, fill: "oklch(0.55 0.2 265)", stroke: "white", strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: "oklch(0.55 0.2 265)", stroke: "white", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
              暂无审查数据
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
