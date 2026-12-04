"use client";

import { useRef } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type BarDatum = { label: string; value: number; color: string };

const AXIS = { fill: "#8a847a", fontSize: 12, fontFamily: "var(--font-geist-sans)" };

/** Restrained vertical bar chart: no gridlines, value labels on top, hairline baseline. */
export function Bars({
  data,
  height = 200,
  max,
  format = (v: number) => String(v),
  ariaLabel,
}: {
  data: BarDatum[];
  height?: number;
  max?: number;
  format?: (v: number) => string;
  ariaLabel: string;
}) {
  // The chart mounts when it scrolls into view, so its bars grow while the reader is looking.
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduced = useReducedMotion();

  return (
    <figure aria-label={ariaLabel} className="w-full">
      <div ref={ref} style={{ height }}>
        {inView && (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 24, right: 4, bottom: 0, left: 4 }} barCategoryGap="28%">
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: "#3a3631" }}
              tick={AXIS}
              interval={0}
            />
            <YAxis hide domain={[0, max ?? "auto"]} />
            <Tooltip
              cursor={{ fill: "rgba(234,229,222,0.04)" }}
              contentStyle={{
                background: "#161614",
                border: "1px solid #3a3631",
                borderRadius: 6,
                color: "#eae5de",
                fontSize: 13,
              }}
              itemStyle={{ color: "#eae5de" }}
              labelStyle={{ color: "#8a847a" }}
              formatter={(v) => [format(Number(v)), ""]}
              separator=""
            />
            <Bar
              dataKey="value"
              radius={[2, 2, 0, 0]}
              isAnimationActive={!reduced}
              animationBegin={120}
              animationDuration={1000}
              animationEasing="ease-out"
            >
              {data.map((d) => (
                <Cell key={d.label} fill={d.color} />
              ))}
              <LabelList
                dataKey="value"
                position="top"
                formatter={(v) => format(Number(v))}
                style={{ fill: "#eae5de", fontSize: 13, fontFamily: "var(--font-geist-mono)" }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        )}
      </div>
      <figcaption className="sr-only">
        {data.map((d) => `${d.label}: ${format(d.value)}`).join(", ")}
      </figcaption>
    </figure>
  );
}
