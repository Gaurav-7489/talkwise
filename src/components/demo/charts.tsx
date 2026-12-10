"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import type { WeekStat } from "@/lib/demo/types";
import { minutesLabel } from "@/lib/demo/selectors";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Weekly minutes, learning and helping stacked                        */
/* ------------------------------------------------------------------ */

export function WeeklyActivityChart({ data, height = 260, compact = false }: { data: WeekStat[]; height?: number; compact?: boolean }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const rows = data.map((d) => ({
    label: format(new Date(d.weekStart), "d MMM"),
    learning: d.learningMins,
    helping: d.helpingMins,
    sessions: d.sessions,
    weekStart: d.weekStart,
  }));
  const total = rows.reduce((n, r) => n + r.learning + r.helping, 0);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4 text-xs text-muted-foreground" aria-hidden={view === "table"}>
          <LegendDot color="var(--series-1)" label="Learning" />
          <LegendDot color="var(--series-2)" label="Helping" />
        </div>
        {!compact && (
          <Button size="sm" variant="ghost" onClick={() => setView((v) => (v === "chart" ? "table" : "chart"))} aria-pressed={view === "table"}>
            {view === "chart" ? "Show as table" : "Show as chart"}
          </Button>
        )}
      </div>
      {view === "chart" ? (
        <div style={{ height }} role="img" aria-label={`Stacked bar chart of minutes spent learning and helping per week, ${minutesLabel(total)} in total.`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: -8 }} barCategoryGap="28%">
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} interval={compact ? 1 : 0} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} width={44} />
              <Tooltip
                cursor={{ fill: "var(--muted)", opacity: 0.7 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const p = payload[0]!.payload as (typeof rows)[number];
                  return (
                    <div className="min-w-40 rounded-lg border bg-surface px-3 py-2 text-xs shadow-lift">
                      <p className="mb-1.5 font-semibold text-foreground">Week of {p.label}</p>
                      <TooltipRow color="var(--series-1)" label="Learning" value={minutesLabel(p.learning)} />
                      <TooltipRow color="var(--series-2)" label="Helping" value={minutesLabel(p.helping)} />
                      <p className="mt-1.5 border-t pt-1.5 text-muted-foreground">
                        {p.sessions} session{p.sessions === 1 ? "" : "s"}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="learning" stackId="a" fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} maxBarSize={34} isAnimationActive={false} />
              <Bar dataKey="helping" stackId="a" fill="var(--series-2)" stroke="var(--surface)" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={34} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <table className="w-full text-sm">
          <caption className="sr-only">Minutes learning and helping per week</caption>
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="py-2 font-medium">Week of</th>
              <th scope="col" className="py-2 text-right font-medium">Learning</th>
              <th scope="col" className="py-2 text-right font-medium">Helping</th>
              <th scope="col" className="py-2 text-right font-medium">Sessions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.weekStart} className="border-b last:border-0">
                <td className="py-2">{r.label}</td>
                <td className="py-2 text-right tabular-nums">{minutesLabel(r.learning)}</td>
                <td className="py-2 text-right tabular-nums">{minutesLabel(r.helping)}</td>
                <td className="py-2 text-right tabular-nums">{r.sessions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-2.5 rounded-[3px]" style={{ background: color }} />
      {label}
    </span>
  );
}

function TooltipRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <p className="flex items-center justify-between gap-4">
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        <span className="size-2 rounded-[2px]" style={{ background: color }} />
        {label}
      </span>
      <span className="font-medium text-foreground tabular-nums">{value}</span>
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Minutes by topic: one series, direct labels                          */
/* ------------------------------------------------------------------ */

export function TopicBars({ rows }: { rows: { name: string; minutes: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.minutes));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.name} className="group">
          <div className="mb-1 flex justify-between text-sm">
            <span className="font-medium">{r.name}</span>
            <span className="text-muted-foreground tabular-nums">{minutesLabel(r.minutes)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" title={`${r.name}: ${minutesLabel(r.minutes)}`}>
            <div className="h-full rounded-full bg-[var(--series-1)] transition-[width] duration-700 group-hover:opacity-85" style={{ width: `${(r.minutes / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Daily activity heatmap (sequential, one hue)                         */
/* ------------------------------------------------------------------ */

/** Spreads each week's minutes over its days with a fixed pseudo-random pattern. */
function dailyFromWeeks(weeks: WeekStat[]) {
  const today = new Date();
  const days: { date: Date; mins: number }[] = [];
  weeks.forEach((w, wi) => {
    const total = w.learningMins + w.helpingMins;
    const weights = Array.from({ length: 7 }, (_, d) => {
      const x = Math.sin((wi + 1) * 12.9898 + (d + 1) * 78.233) * 43758.5453;
      const r = x - Math.floor(x);
      return r < 0.45 ? 0 : r;
    });
    const sum = weights.reduce((a, b) => a + b, 0) || 1;
    for (let d = 0; d < 7; d++) {
      const date = new Date(w.weekStart);
      date.setDate(date.getDate() + d);
      const mins = date > today ? -1 : Math.round((total * weights[d]!) / sum);
      days.push({ date, mins });
    }
  });
  return days;
}

export function ActivityHeatmap({ weeks }: { weeks: WeekStat[] }) {
  const days = useMemo(() => dailyFromWeeks(weeks), [weeks]);
  const level = (m: number) => (m <= 0 ? 0 : m < 20 ? 1 : m < 40 ? 2 : m < 70 ? 3 : 4);
  const activeDays = days.filter((d) => d.mins > 0).length;
  const labels = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
        <div className="grid shrink-0 grid-rows-7 gap-1 pt-0 text-[10px] text-muted-foreground" aria-hidden>
          {labels.map((l, i) => (
            <span key={i} className="flex h-3.5 items-center">
              {l}
            </span>
          ))}
        </div>
        <div className="grid grid-flow-col grid-rows-7 gap-1" role="img" aria-label={`Daily activity over the last ${weeks.length} weeks: active on ${activeDays} days.`}>
          {days.map((d, i) => (
            <span
              key={i}
              title={d.mins < 0 ? undefined : `${format(d.date, "EEE d MMM")}: ${d.mins ? minutesLabel(d.mins) : "no activity"}`}
              className={cn("size-3.5 rounded-[3px] transition-transform hover:scale-125", d.mins < 0 && "opacity-0")}
              style={{ background: `var(--heat-${level(d.mins)})` }}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>{activeDays} active days</span>
        <span className="flex items-center gap-1">
          Less
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className="size-3 rounded-[3px]" style={{ background: `var(--heat-${l})` }} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}

/** Thin single-series bars for the dashboard. */
export function MiniBars({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex h-20 items-end gap-1.5" role="img" aria-label={`Minutes per week: ${values.join(", ")}`}>
      {values.map((v, i) => (
        <div key={i} className="group relative flex flex-1 flex-col items-center justify-end" style={{ height: "100%" }}>
          <div
            className={cn("w-full rounded-t-[4px] transition-colors", i === values.length - 1 ? "bg-[var(--series-1)]" : "bg-[var(--series-1)]/35 group-hover:bg-[var(--series-1)]/60")}
            style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
          />
          <span className="pointer-events-none absolute -top-6 rounded bg-foreground px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap text-background opacity-0 transition-opacity group-hover:opacity-100">
            {labels[i]}: {minutesLabel(v)}
          </span>
        </div>
      ))}
    </div>
  );
}
