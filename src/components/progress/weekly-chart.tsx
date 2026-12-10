"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";

export type WeeklyPoint = { week_start: string; sessions: number; minutes: number };

/** Completed sessions per week (last 8 weeks). One series: one hue, no legend, table view available. */
export function WeeklyChart({ data }: { data: WeeklyPoint[] }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const rows = data.map((d) => ({ ...d, label: format(new Date(d.week_start), "d MMM") }));
  const total = rows.reduce((n, r) => n + r.sessions, 0);

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Button size="sm" variant="ghost" onClick={() => setView((v) => (v === "chart" ? "table" : "chart"))} aria-pressed={view === "table"}>
          {view === "chart" ? "Show as table" : "Show as chart"}
        </Button>
      </div>
      {view === "chart" ? (
        <div className="h-64" role="img" aria-label={`Bar chart of completed sessions per week over the last 8 weeks, ${total} in total.`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -20 }} barCategoryGap="30%">
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <Tooltip
                cursor={{ fill: "var(--muted)", opacity: 0.6 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const p = payload[0]!.payload as (typeof rows)[number];
                  return (
                    <div className="rounded-md border bg-surface px-3 py-2 text-xs shadow-md">
                      <p className="font-medium text-foreground">Week of {p.label}</p>
                      <p className="text-muted-foreground">
                        {p.sessions} session{p.sessions === 1 ? "" : "s"} · {p.minutes} min
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="sessions" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <table className="w-full text-sm">
          <caption className="sr-only">Completed sessions per week</caption>
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="py-2 font-medium">Week of</th>
              <th scope="col" className="py-2 text-right font-medium">Sessions</th>
              <th scope="col" className="py-2 text-right font-medium">Minutes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.week_start} className="border-b last:border-0">
                <td className="py-2">{r.label}</td>
                <td className="py-2 text-right tabular-nums">{r.sessions}</td>
                <td className="py-2 text-right tabular-nums">{r.minutes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
