"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Reveal, RevealLines } from "@/components/motion/reveal";
import { LanguagePicker } from "@/components/learn/language-picker";
import { ErrorState, LoadingState } from "@/components/state/states";
import { buttonVariants } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/label";
import { nextStep, useSession } from "@/lib/session";
import { TOPIC_NOTES, useTopic } from "@/lib/topics";

const PLAN = [
  ["Diagnostic", "Three questions to find your starting point."],
  ["Tutoring", "Progressive hints on anything you missed."],
  ["Explain it back", "Describe the idea in your own words."],
  ["Final check", "Three new questions on the same skills."],
];

export function SubjectIntro({ slug }: { slug: string }) {
  const { topic, loading, error, retry } = useTopic(slug);
  const { runs } = useSession();

  if (loading) return <LoadingState label="Loading subject" />;
  if (error || !topic)
    return <ErrorState title="Subject unavailable" message={error?.message} onRetry={retry} />;

  const run = runs[topic];
  const step = nextStep(run, slug);
  const started = !!run?.before;

  return (
    <div className="grid gap-16 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <Link href="/dashboard" className="type-small inline-flex items-center gap-2 text-ash hover:text-ivory">
          <ArrowLeft className="size-4" /> All subjects
        </Link>
        <Eyebrow accent className="mt-10 block">Subject</Eyebrow>
        <RevealLines className="type-display mt-5" lines={topic.split(/(?<=:)\s|\s(?=&)/)} />
        {TOPIC_NOTES[topic] && (
          <Reveal delay={0.3}>
            <p className="type-body mt-8 max-w-md text-ash">{TOPIC_NOTES[topic]}</p>
          </Reveal>
        )}
      </div>

      <Reveal delay={0.2} className="space-y-10 lg:col-span-5 lg:pt-24">
        <ol className="border-t border-stone/60">
          {PLAN.map(([title, body], i) => (
            <li key={title} className="grid grid-cols-[2.5rem_1fr] border-b border-stone/60 py-4">
              <span className="type-metric pt-0.5 text-sm text-ash">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="block text-[0.9375rem] text-ivory">{title}</span>
                <span className="type-small block text-ash">{body}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="space-y-4">
          <Eyebrow>Tutoring language</Eyebrow>
          <LanguagePicker />
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href={step.href} className={buttonVariants({ size: "lg" })}>
            {step.label}
            <ArrowRight />
          </Link>
          {started && step.stage !== "Not started" && (
            <Link
              href={`/assessment/${slug}/before`}
              className={buttonVariants({ variant: "link", className: "text-sm text-ash" })}
            >
              Start over
            </Link>
          )}
        </div>
      </Reveal>
    </div>
  );
}
