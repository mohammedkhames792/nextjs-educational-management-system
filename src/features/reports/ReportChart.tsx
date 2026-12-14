"use client";

import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartCard } from "@/components/ui/Card";
import { CHART_COLORS, axisProps, gridProps, tooltipStyle } from "@/components/charts/chartTheme";
import type { ChartSpec } from "./reportBuilders";

export function ReportChart({ spec }: { spec: ChartSpec }) {
  const empty = !spec.data.length || spec.data.every((d) => !d.value);
  return (
    <ChartCard title={spec.title}>
      <div className="h-64">
        {empty ? (
          <p className="grid h-full place-items-center text-sm text-muted">No data for the selected filters</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {spec.kind === "pie" ? (
              <PieChart>
                <Pie data={spec.data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>{spec.data.map((d, i) => <Cell key={d.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            ) : spec.kind === "line" ? (
              <LineChart data={spec.data}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} />
                <YAxis unit={spec.unit} {...axisProps} width={44} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="value" name={spec.title} stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            ) : (
              <BarChart data={spec.data}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} interval={0} tick={{ fill: "var(--muted)", fontSize: 10 }} />
                <YAxis unit={spec.unit} {...axisProps} width={44} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--surface2)" }} />
                <Bar dataKey="value" name={spec.title} radius={[6, 6, 0, 0]}>{spec.data.map((d, i) => <Cell key={d.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </ChartCard>
  );
}

