"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";

/** Single-series daily bar chart (one hue, no legend); the page renders one per measure. */
export function DailyChart({ data, dataKey, label }: { data: { day: string; sessions: number; registrations: number }[]; dataKey: "sessions" | "registrations"; label: string }) {
  const rows = data.map((d) => ({ ...d, label: format(new Date(d.day), "d MMM") }));
  const total = rows.reduce((n, r) => n + r[dataKey], 0);
  return (
    <div className="h-52" role="img" aria-label={`${label} per day over the last 14 days, ${total} in total.`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 4, bottom: 0, left: -24 }} barCategoryGap="25%">
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.6 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0]!.payload as (typeof rows)[number];
              return (
                <div className="rounded-md border bg-surface px-3 py-2 text-xs shadow-md">
                  <p className="font-medium text-foreground">{p.label}</p>
                  <p className="text-muted-foreground">
                    {p[dataKey]} {label.toLowerCase()}
                  </p>
                </div>
              );
            }}
          />
          <Bar dataKey={dataKey} fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
