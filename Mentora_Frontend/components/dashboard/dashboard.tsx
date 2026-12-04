"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Reveal, RevealGroup, RevealLines } from "@/components/motion/reveal";
import { RevealItem } from "@/components/motion/reveal-item";
import { CountUp } from "@/components/motion/count-up";
import { LanguagePicker } from "@/components/learn/language-picker";
import { EmptyState, ErrorState, LoadingState } from "@/components/state/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { Divider } from "@/components/ui/divider";
import { Eyebrow } from "@/components/ui/label";
import { VerdictBadge } from "@/components/ui/verdict-badge";
import { nextStep, session, useSession } from "@/lib/session";
import { TOPIC_NOTES, slugify, useTopics } from "@/lib/topics";
import { useAsync } from "@/lib/use-async";
import { api } from "@/services/api";

export function Dashboard() {
  const { studentId, name, runs } = useSession();
  const topics = useTopics();
  const progress = useAsync(() => api.getProgress(studentId!), studentId);

  const inProgress = Object.entries(runs).find(([, r]) => r.before && !r.after);
  const progressByTopic = new Map(progress.data?.topics.map((t) => [t.topic, t]));

  return (
    <div className="space-y-24 md:space-y-32">
      {/* ---------- Welcome ---------- */}
      <section className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Eyebrow accent>Dashboard · {studentId}</Eyebrow>
          <RevealLines
            className="type-h1 mt-5"
            lines={["Good to see you,", <em key="n" className="text-champagne">{name ?? studentId}.</em>]}
          />
          <Reveal delay={0.25}>
            <p className="type-body mt-6 max-w-md text-ash">
              Choose a subject, pick the language you think in, and Mentora will find
              where to begin.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.3} className="lg:col-span-4 lg:col-start-9 lg:self-end">
          {inProgress ? (
            <ContinueCard topic={inProgress[0]} />
          ) : (
            <div className="border-l border-stone/60 pl-6">
              <Eyebrow>Session</Eyebrow>
              <p className="type-small mt-3 text-ash">
                No session in progress. Start with any subject below.
              </p>
              <Button variant="link" size="sm" className="mt-4 text-sm text-ash" onClick={session.signOut}>
                Switch student
              </Button>
            </div>
          )}
        </Reveal>
      </section>

      {/* ---------- Language ---------- */}
      <section className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Eyebrow>01 · Tutoring language</Eyebrow>
          <p className="type-small mt-3 max-w-xs text-ash">
            Hints and feedback will be written in this language. You can change it at any time.
          </p>
        </div>
        <div className="lg:col-span-8">
          <LanguagePicker />
        </div>
      </section>

      {/* ---------- Subjects ---------- */}
      <section className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Eyebrow>02 · Subjects</Eyebrow>
          <p className="type-small mt-3 max-w-xs text-ash">
            Each session is a short diagnostic, guided tutoring and a final check.
          </p>
        </div>
        <div className="lg:col-span-8">
          {topics.loading && <LoadingState label="Loading subjects" />}
          {topics.error && (
            <ErrorState
              title="Subjects could not be loaded"
              message={topics.error.message}
              onRetry={topics.retry}
            />
          )}
          {topics.data && (
            <RevealGroup>
              {topics.data.map((t, i) => {
                const step = nextStep(runs[t], slugify(t));
                return (
                  <RevealItem key={t}>
                    <Link
                      href={`/learn/${slugify(t)}`}
                      className="group relative grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-4 border-t border-stone/60 py-6 transition-colors duration-300 hover:bg-charcoal/50 md:grid-cols-[3.5rem_1fr_10rem_auto] md:py-8"
                    >
                      {/* Hover rule: a champagne hairline draws across the top border. */}
                      <span
                        aria-hidden
                        className="absolute inset-x-0 -top-px h-px origin-left scale-x-0 bg-champagne transition-transform duration-500 ease-editorial group-hover:scale-x-100"
                      />
                      <span className="type-metric self-start pt-2 text-sm text-ash transition-colors group-hover:text-champagne">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span>
                        <span className="type-h2 block transition-colors group-hover:text-champagne">{t}</span>
                        {TOPIC_NOTES[t] && (
                          <span className="type-small mt-2 block max-w-md text-ash">{TOPIC_NOTES[t]}</span>
                        )}
                      </span>
                      <span className="type-label hidden text-ash md:block">{step.stage}</span>
                      <ArrowUpRight className="size-5 text-ash transition-transform duration-300 ease-editorial group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ivory" />
                    </Link>
                  </RevealItem>
                );
              })}
              <div className="border-t border-stone/60" />
            </RevealGroup>
          )}
        </div>
      </section>

      {/* ---------- Progress ---------- */}
      <section className="space-y-10">
        <Divider label="03 · Your progress" />
        {progress.loading && <LoadingState label="Loading progress" />}
        {progress.error && (
          <ErrorState title="Progress could not be loaded" message={progress.error.message} onRetry={progress.retry} />
        )}
        {progress.data && progress.data.topics.length === 0 && (
          <EmptyState
            eyebrow="Nothing yet"
            title="Your learning history starts here."
            body="Complete a diagnostic and Mentora will begin tracking your score, independence and understanding for each subject."
          />
        )}
        {progress.data && progress.data.topics.length > 0 && (
          <RevealGroup className="grid gap-px overflow-hidden rounded-lg border border-stone/60 bg-stone/60 md:grid-cols-2">
            {progress.data.topics.map((p) => (
              <RevealItem key={p.topic} className="bg-charcoal md:last:odd:col-span-2">
              <Link
                href={`/results/${slugify(p.topic)}`}
                className="group flex h-full flex-col gap-6 p-6 transition-colors duration-300 hover:bg-graphite/70 md:p-8"
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="type-h3">{p.topic}</span>
                  <ArrowUpRight className="size-4 text-ash group-hover:text-ivory" />
                </div>
                <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                  <Stat label="Before" value={p.before_score} />
                  <Stat label="After" value={p.after_score} />
                  <Stat
                    label="Gain"
                    value={p.learning_gain}
                    signed
                    accent={(p.learning_gain ?? 0) > 0}
                  />
                  <Stat label="Hint level" value={p.max_hint_level_used} of={3} />
                </div>
                {p.understanding && <VerdictBadge verdict={p.understanding} className="self-start" />}
              </Link>
              </RevealItem>
            ))}
          </RevealGroup>
        )}
        {progressByTopic.size > 0 && (
          <Link href="/results" className={buttonVariants({ variant: "secondary" })}>
            All results
            <ArrowRight />
          </Link>
        )}
      </section>
    </div>
  );
}

function ContinueCard({ topic }: { topic: string }) {
  const { runs } = useSession();
  const step = nextStep(runs[topic], slugify(topic));
  return (
    <div className="surface-raised p-6">
      <Eyebrow accent>Continue learning</Eyebrow>
      <p className="type-h2 mt-3">{topic}</p>
      <p className="type-small mt-2 text-ash">Next: {step.label.toLowerCase()}.</p>
      <Link href={step.href} className={buttonVariants({ className: "mt-6 w-full" })}>
        {step.label}
        <ArrowRight />
      </Link>
    </div>
  );
}

function Stat({
  label,
  value,
  of,
  signed,
  accent,
}: {
  label: string;
  value: number | null;
  of?: number;
  signed?: boolean;
  accent?: boolean;
}) {
  return (
    <div>
      <p className="type-label text-ash">{label}</p>
      <p className={`type-metric mt-1 text-2xl ${accent ? "text-champagne" : "text-ivory"}`}>
        {value === null ? "—" : <CountUp value={value} signed={signed} />}
        {of && value !== null && <span className="text-base text-ash">/{of}</span>}
      </p>
    </div>
  );
}
