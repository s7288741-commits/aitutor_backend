"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCw } from "lucide-react";
import { Bars } from "@/components/analytics/bars";
import { CountUp } from "@/components/motion/count-up";
import { GrowBar } from "@/components/motion/grow-bar";
import { Reveal, RevealGroup, RevealLines } from "@/components/motion/reveal";
import { RevealItem } from "@/components/motion/reveal-item";
import { DURATION, EASE } from "@/lib/motion";
import { DemoNotice } from "@/components/state/demo-notice";
import { EmptyState, ErrorState, LoadingState } from "@/components/state/states";
import { Button } from "@/components/ui/button";
import { Divider } from "@/components/ui/divider";
import { Eyebrow } from "@/components/ui/label";
import { useTopics } from "@/lib/topics";
import { useAsync } from "@/lib/use-async";
import { IS_MOCK, api } from "@/services/api";
import type { Insights } from "@/types/api";
import { cn } from "@/lib/utils";

const fmt = (v: number | null, digits = 1) => (v === null ? "—" : Number(v.toFixed(digits)).toString());

export function TeacherInsights() {
  const topics = useTopics();
  const [picked, setPicked] = useState<string | null>(null);
  const [sampleFor, setSampleFor] = useState<string | null>(null);
  const topic = picked ?? topics.data?.[0] ?? null;
  const insights = useAsync(() => api.getInsights(topic!), topic);

  return (
    <div className="space-y-16 md:space-y-20">
      <section className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Eyebrow accent>Teacher insights</Eyebrow>
          <RevealLines className="type-h1 mt-5" lines={["How the class", <em key="2" className="text-champagne">is learning.</em>]} />
        </div>
        <Reveal delay={0.25} className="lg:col-span-4 lg:col-start-9 lg:self-end">
          <p className="type-small max-w-sm text-ash">
            Aggregated from saved student sessions: scores, hint use and explanation verdicts.
            No AI is used to build this report, so it can be refreshed freely.
          </p>
        </Reveal>
      </section>

      {/* Subject selector */}
      <section>
        {topics.loading && <LoadingState label="Loading subjects" />}
        {topics.error && <ErrorState title="Subjects could not be loaded" message={topics.error.message} onRetry={topics.retry} />}
        {topics.data && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-y border-stone/60 py-3">
            <div role="group" aria-label="Subject" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {topics.data.map((t) => (
                <button
                  key={t}
                  aria-pressed={t === topic}
                  onClick={() => setPicked(t)}
                  className={cn(
                    "relative h-10 shrink-0 rounded-md px-4 text-sm whitespace-nowrap transition-colors duration-200",
                    t === topic ? "text-ivory" : "text-ash hover:text-ivory"
                  )}
                >
                  {t === topic && (
                    <motion.span
                      layoutId="teacher-subject"
                      aria-hidden
                      className="absolute inset-0 rounded-md bg-graphite"
                      transition={{ duration: DURATION.ui, ease: EASE }}
                    />
                  )}
                  <span className="relative">{t}</span>
                </button>
              ))}
            </div>
            <Button variant="ghost" size="sm" onClick={insights.retry} disabled={insights.loading}>
              <RotateCw /> Refresh
            </Button>
          </div>
        )}
      </section>

      {insights.loading && <LoadingState label="Building the class report" />}
      {insights.error && (
        <ErrorState title="Insights could not be loaded" message={insights.error.message} onRetry={insights.retry} />
      )}
      <DemoNotice kind="data" />
      <AnimatePresence mode="wait">
        {insights.data && (
          <motion.div
            key={`${insights.data.topic}|${sampleFor === topic ? "sample" : "real"}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: DURATION.ui, ease: EASE }}
          >
            {insights.data.students === 0 && sampleFor === topic ? (
              <div className="space-y-10">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <DemoNotice kind="sample" force className="flex-1" />
                  <Button variant="secondary" size="sm" onClick={() => setSampleFor(null)}>
                    Hide sample
                  </Button>
                </div>
                <Report r={api.getSampleInsights(topic!)} />
              </div>
            ) : (
              <Report r={insights.data} onSample={IS_MOCK ? () => setSampleFor(topic) : undefined} />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Report({ r, onSample }: { r: Insights; onSample?: () => void }) {
  if (r.students === 0)
    return (
      <EmptyState
        eyebrow={r.topic}
        title="No students assessed yet."
        body="Once students complete this subject, averages, common mistakes and hint use will appear here. Nothing is shown until real sessions exist."
        action={
          onSample && (
            <Button variant="secondary" onClick={onSample}>
              Preview with a synthetic sample class
            </Button>
          )
        }
      />
    );

  const maxMistake = Math.max(1, ...r.top_weak_concepts.map((c) => c.count));
  const kpis: [string, number | null, { decimals: number; signed?: boolean; of?: number }][] = [
    ["Students assessed", r.students, { decimals: 0 }],
    ["Average diagnostic", r.avg_before_score, { decimals: 1, of: 3 }],
    ["Average final", r.avg_after_score, { decimals: 1, of: 3 }],
    ["Average gain", r.avg_learning_gain, { decimals: 1, signed: true }],
  ];

  return (
    <div className="space-y-20">
      <RevealGroup className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-stone/60 bg-stone/60 lg:grid-cols-4">
        <dl className="contents">
          {kpis.map(([label, value, o], i) => (
            <RevealItem key={label} className="bg-charcoal p-6 md:p-8">
              <dt className="type-label text-ash">{label}</dt>
              <dd className={cn("type-metric mt-4 text-4xl md:text-5xl", i === 3 ? "text-champagne" : "text-ivory")}>
                {value === null ? "—" : <CountUp value={value} decimals={o.decimals} signed={o.signed} delay={0.1 * i} />}
                {o.of && value !== null && <span className="text-2xl text-ash">/{o.of}</span>}
              </dd>
            </RevealItem>
          ))}
        </dl>
      </RevealGroup>

      <section className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Divider label="Average improvement" />
          <div className="mt-6">
            <Bars
              ariaLabel="Average before and after scores"
              height={240}
              max={3}
              format={(v) => fmt(v)}
              data={[
                { label: "Diagnostic", value: r.avg_before_score ?? 0, color: "#3a3631" },
                { label: "Final", value: r.avg_after_score ?? 0, color: "#a89b7a" },
              ]}
            />
          </div>
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <Divider label="Most common mistakes" />
          {r.top_weak_concepts.length === 0 ? (
            <p className="type-small mt-6 text-ash">No recurring mistakes recorded.</p>
          ) : (
            <ol className="mt-6">
              {r.top_weak_concepts.map((c, i) => (
                <li key={c.mistake} className="border-b border-stone/60 py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="flex items-baseline gap-4">
                      <span className="type-metric text-sm text-ash">{String(i + 1).padStart(2, "0")}</span>
                      <span className="text-[0.9375rem] text-ivory">{c.mistake}</span>
                    </span>
                    <span className="type-metric text-sm text-ash">{c.count} {c.count === 1 ? "student" : "students"}</span>
                  </div>
                  <GrowBar className="mt-3" value={c.count / maxMistake} delay={0.1 * i} />
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      <section className="grid gap-12 lg:grid-cols-2">
        <div>
          <Divider label="Highest hint level used" />
          <p className="type-small mt-4 text-ash">Fewer hints means more independent learners.</p>
          <div className="mt-4">
            <Bars
              ariaLabel="Distribution of highest hint level used"
              data={(["0", "1", "2", "3"] as const).map((k) => ({
                label: k === "0" ? "No hints" : `Level ${k}`,
                value: r.hint_level_distribution[k],
                color: ["#eae5de", "#a89b7a", "#8c6a43", "#3a3631"][Number(k)],
              }))}
            />
          </div>
        </div>
        <div>
          <Divider label="Understanding verdicts" />
          <p className="type-small mt-4 text-ash">From explain-it-back evaluations.</p>
          <div className="mt-4">
            <Bars
              ariaLabel="Distribution of understanding verdicts"
              data={[
                { label: "Understood", value: r.understanding_distribution.understood, color: "#8fa37e" },
                { label: "Partly", value: r.understanding_distribution.partial, color: "#c9a25b" },
                { label: "Not yet", value: r.understanding_distribution.not_yet, color: "#b9826a" },
              ]}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
