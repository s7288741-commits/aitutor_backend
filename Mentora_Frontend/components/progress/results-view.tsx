"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { Bars } from "@/components/analytics/bars";
import { CountUp } from "@/components/motion/count-up";
import { DURATION, EASE } from "@/lib/motion";
import { Reveal, RevealGroup, RevealLines } from "@/components/motion/reveal";
import { RevealItem } from "@/components/motion/reveal-item";
import { DemoNotice } from "@/components/state/demo-notice";
import { EmptyState, ErrorState, LoadingState } from "@/components/state/states";
import { buttonVariants } from "@/components/ui/button";
import { Divider } from "@/components/ui/divider";
import { Eyebrow } from "@/components/ui/label";
import { VERDICT, VerdictBadge } from "@/components/ui/verdict-badge";
import { useSession } from "@/lib/session";
import { slugify, useTopic } from "@/lib/topics";
import { useAsync } from "@/lib/use-async";
import { api } from "@/services/api";
import type { TopicProgress } from "@/types/api";
import { cn } from "@/lib/utils";

const INDEPENDENCE = [
  "Solved without any hints.",
  "Needed only a gentle nudge.",
  "Needed concept guidance.",
  "Needed a worked example.",
];

const VERDICT_COPY = {
  understood: "Your explanation showed real understanding of the concept.",
  partial: "Your explanation captured part of the idea. One more pass will make it complete.",
  not_yet: "Understanding is not demonstrated yet. Explaining it again is the fastest way there.",
};

export function ResultsView({ slug }: { slug?: string }) {
  const { studentId } = useSession();
  const progress = useAsync(() => api.getProgress(studentId!), studentId);
  const t = useTopic(slug ?? null);
  const focusLoading = slug ? t.loading : false;

  if (progress.loading || focusLoading) return <LoadingState label="Gathering your evidence" />;
  if (progress.error)
    return <ErrorState title="Results could not be loaded" message={progress.error.message} onRetry={progress.retry} />;

  const all = progress.data?.topics ?? [];
  const focus = slug && t.topic ? all.find((p) => p.topic === t.topic) : undefined;

  return (
    <div className="space-y-24 md:space-y-32">
      {slug && t.topic && !focus && (
        <EmptyState
          eyebrow={t.topic}
          title="No results for this subject yet."
          body="Complete the diagnostic and the final check, and your three proofs of learning will appear here."
          action={
            <Link href={`/learn/${slug}`} className={buttonVariants()}>
              Go to subject <ArrowRight />
            </Link>
          }
        />
      )}
      {focus && <ThreeProofs p={focus} slug={slug!} />}
      <History all={all} current={focus?.topic} />
      {all.length > 0 && <DemoNotice kind="data" />}
    </div>
  );
}

function ThreeProofs({ p, slug }: { p: TopicProgress; slug: string }) {
  const hint = p.max_hint_level_used ?? 0;
  const gain = p.learning_gain;
  const pending = p.after_score === null;

  return (
    <div className="space-y-20">
      <section className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Eyebrow accent>Your learning results · {p.topic}</Eyebrow>
          <RevealLines
            className="type-display mt-6"
            lines={["Three proofs", <em key="2" className="text-ash">of learning.</em>]}
          />
        </div>
        <Reveal delay={0.3} className="lg:col-span-4 lg:self-end">
          <p className="type-body max-w-sm text-ash">
            Each proof is independent evidence: a better score, more independence, and an
            explanation in your own words.
          </p>
        </Reveal>
      </section>

      <RevealGroup className="grid gap-px overflow-hidden rounded-lg border border-stone/60 bg-stone/60 lg:grid-cols-3">
        {/* 01 · Score */}
        <RevealItem className="flex flex-col bg-charcoal p-6 md:p-8">
          <ProofHead n="01" title="Score went up" />
          <p className="type-metric mt-8 text-5xl text-ivory md:text-6xl">
            {p.before_score === null ? "—" : <CountUp value={p.before_score} delay={0.2} />}
            <span className="mx-3 text-ash">→</span>
            {p.after_score === null ? "—" : <CountUp value={p.after_score} delay={0.5} />}
          </p>
          <p className={cn("type-small mt-3", (gain ?? 0) > 0 ? "text-champagne" : "text-ash")}>
            {pending
              ? "Final check not taken yet."
              : `Learning gain ${gain! > 0 ? "+" : ""}${gain} · ${
                  gain! > 0 ? `improved by ${gain} correct ${gain === 1 ? "answer" : "answers"}` : gain === 0 ? "same score" : "lower score"
                }`}
          </p>
          <div className="mt-auto pt-8">
            <Bars
              ariaLabel="Before and after quiz scores"
              height={150}
              max={3}
              data={[
                { label: "Before", value: p.before_score ?? 0, color: "#3a3631" },
                { label: "After", value: p.after_score ?? 0, color: "#a89b7a" },
              ]}
            />
          </div>
        </RevealItem>

        {/* 02 · Independence */}
        <RevealItem className="flex flex-col bg-charcoal p-6 md:p-8">
          <ProofHead n="02" title="Needed less help" />
          <p className="type-metric mt-8 text-5xl text-ivory md:text-6xl">
            <CountUp value={hint} delay={0.3} />
            <span className="text-2xl text-ash"> / 3</span>
          </p>
          <p className="type-small mt-3 text-ash">Highest hint level · {INDEPENDENCE[Math.min(hint, 3)]}</p>
          <motion.ol
            className="mt-auto space-y-1.5 pt-8"
            aria-label="Hint ladder"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.5 }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.3 } } }}
          >
            {["No hints", "Gentle nudge", "Concept guidance", "Similar example"].map((l, i) => (
              <motion.li
                key={l}
                aria-current={i === hint ? "step" : undefined}
                variants={{
                  hidden: { opacity: 0, x: -8 },
                  show: { opacity: 1, x: 0, transition: { duration: DURATION.ui, ease: EASE } },
                }}
                className={cn(
                  "flex items-center justify-between rounded-sm border px-3 py-2 text-sm",
                  i === hint ? "border-champagne bg-graphite/60 text-ivory" : i < hint ? "border-stone/60 text-ash" : "border-stone/30 text-ash/50"
                )}
              >
                <span>{l}</span>
                <span className="type-metric text-xs">L{i}</span>
              </motion.li>
            ))}
          </motion.ol>
        </RevealItem>

        {/* 03 · Understanding */}
        <RevealItem className="flex flex-col bg-charcoal p-6 md:p-8">
          <ProofHead n="03" title="Can explain why" />
          {p.understanding ? (
            <>
              <p className="type-h1 mt-8">{VERDICT[p.understanding].label}</p>
              <VerdictBadge verdict={p.understanding} className="mt-4 self-start" />
              <p className="type-small mt-auto pt-8 text-ash">{VERDICT_COPY[p.understanding]}</p>
            </>
          ) : (
            <>
              <p className="type-h1 mt-8 text-ash">Not assessed</p>
              <p className="type-small mt-auto pt-8 text-ash">
                Explain-it-back runs during tutoring, after a correct answer.
              </p>
            </>
          )}
        </RevealItem>
      </RevealGroup>

      {/* Recommendation */}
      <section className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Eyebrow>What to do next</Eyebrow>
        </div>
        <div className="lg:col-span-8">
          {p.weak_concept ? (
            <>
              <p className="type-small text-ash">Concept to strengthen</p>
              <p className="type-h1 mt-2">{p.weak_concept}</p>
            </>
          ) : (
            <p className="type-h2">No weak concept recorded for this subject.</p>
          )}
          <p className="type-body mt-5 max-w-prose text-ash">
            {pending
              ? "Take the final check to complete your evidence."
              : p.understanding !== "understood"
                ? "Run the session again. A second explanation is often where the idea settles."
                : hint > 1
                  ? "Try another round aiming for fewer hints. Independence is the next proof to improve."
                  : "Strong result. Try another subject to keep building."}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={pending ? `/assessment/${slug}/after` : `/assessment/${slug}/before`}
              className={buttonVariants()}
            >
              {pending ? "Take the final check" : "Practise again"} <ArrowRight />
            </Link>
            <Link href="/dashboard" className={buttonVariants({ variant: "secondary" })}>
              Choose another subject
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function ProofHead({ n, title }: { n: string; title: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="type-h3">{title}</span>
      <span className="type-metric text-sm text-champagne">{n}</span>
    </div>
  );
}

function History({ all, current }: { all: TopicProgress[]; current?: string }) {
  const rest = all.filter((p) => p.topic !== current);
  if (!current && all.length === 0)
    return (
      <EmptyState
        eyebrow="Results"
        title="No learning history yet."
        body="Complete a subject session and your before and after scores, hint use and understanding will be collected here."
        action={
          <Link href="/dashboard" className={buttonVariants()}>
            Start learning <ArrowRight />
          </Link>
        }
      />
    );
  if (rest.length === 0) return null;

  return (
    <section className="space-y-8">
      {current ? <Divider label="Other subjects" /> : (
        <div>
          <Eyebrow accent>Results</Eyebrow>
          <h1 className="type-h1 mt-5">Subject history</h1>
        </div>
      )}
      {/* Phones: one card per subject. */}
      <RevealGroup className="grid gap-px overflow-hidden rounded-lg border border-stone/60 bg-stone/60 md:hidden">
        {rest.map((p) => (
          <RevealItem key={p.topic} className="bg-charcoal">
            <Link href={`/results/${slugify(p.topic)}`} className="block p-5 transition-colors active:bg-graphite/60">
              <span className="flex items-start justify-between gap-4">
                <span className="font-serif text-2xl leading-tight">{p.topic}</span>
                <ArrowUpRight className="mt-1 size-4 shrink-0 text-ash" />
              </span>
              <span className="mt-4 grid grid-cols-4 gap-3">
                {[
                  ["Before", p.before_score ?? "—"],
                  ["After", p.after_score ?? "—"],
                  ["Gain", p.learning_gain === null ? "—" : `${p.learning_gain > 0 ? "+" : ""}${p.learning_gain}`],
                  ["Hints", `${p.max_hint_level_used ?? 0}/3`],
                ].map(([k, v]) => (
                  <span key={k}>
                    <span className="type-label block text-[0.625rem] text-ash">{k}</span>
                    <span className="type-metric mt-1 block text-ivory">{v}</span>
                  </span>
                ))}
              </span>
              {p.understanding && <VerdictBadge verdict={p.understanding} className="mt-4" />}
            </Link>
          </RevealItem>
        ))}
      </RevealGroup>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[40rem] text-left">
          <thead>
            <tr className="border-b border-stone/60">
              {["Subject", "Before", "After", "Gain", "Hint level", "Understanding", ""].map((h) => (
                <th key={h} scope="col" className="type-label py-3 pr-4 font-medium text-ash">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rest.map((p) => (
              <tr key={p.topic} className="border-b border-stone/60 transition-colors duration-200 hover:bg-charcoal/50">
                <td className="py-5 pr-4 font-serif text-2xl">{p.topic}</td>
                <td className="type-metric py-5 pr-4">{p.before_score ?? "—"}</td>
                <td className="type-metric py-5 pr-4">{p.after_score ?? "—"}</td>
                <td className={cn("type-metric py-5 pr-4", (p.learning_gain ?? 0) > 0 && "text-champagne")}>
                  {p.learning_gain === null ? "—" : `${p.learning_gain > 0 ? "+" : ""}${p.learning_gain}`}
                </td>
                <td className="type-metric py-5 pr-4">{p.max_hint_level_used ?? "—"}/3</td>
                <td className="py-5 pr-4">
                  {p.understanding ? <VerdictBadge verdict={p.understanding} /> : <span className="text-ash">—</span>}
                </td>
                <td className="py-5 text-right">
                  <Link href={`/results/${slugify(p.topic)}`} aria-label={`Open ${p.topic} results`} className="inline-flex text-ash hover:text-ivory">
                    <ArrowUpRight className="size-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
