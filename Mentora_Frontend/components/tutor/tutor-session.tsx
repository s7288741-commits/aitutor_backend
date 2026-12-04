"use client";

import Link from "next/link";
import { useMemo, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { CountUp } from "@/components/motion/count-up";
import { RevealGroup } from "@/components/motion/reveal";
import { RevealItem } from "@/components/motion/reveal-item";
import { ExplainBack } from "@/components/tutor/explain-back";
import { HintReview } from "@/components/tutor/hint-review";
import { LanguageSwitch } from "@/components/learn/language-switch";
import { DemoNotice } from "@/components/state/demo-notice";
import { EmptyState, ErrorState, LoadingState } from "@/components/state/states";
import { buttonVariants } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/label";
import { VerdictBadge } from "@/components/ui/verdict-badge";
import { session, useSession } from "@/lib/session";
import { useTopic } from "@/lib/topics";
import { DURATION, EASE, scrollIntoViewTop } from "@/lib/motion";
import { useStoredState } from "@/lib/use-stored-state";
import { isCorrect } from "@/services/api";
import type { QuizQuestion } from "@/types/api";
import { cn } from "@/lib/utils";

type Phase = { kind: "review"; i: number } | { kind: "explain" } | { kind: "done" };

export function TutorSession({ slug }: { slug: string }) {
  const t = useTopic(slug);
  const { runs } = useSession();

  if (t.loading) return <LoadingState label="Opening the tutor" />;
  if (t.error || !t.topic) return <ErrorState title="Subject unavailable" message={t.error?.message} onRetry={t.retry} />;

  const run = runs[t.topic];
  if (!run?.before)
    return (
      <EmptyState
        eyebrow={t.topic}
        title="Start with the diagnostic."
        body="The tutor works from your diagnostic answers, so it knows exactly what to teach."
        action={
          <Link href={`/assessment/${slug}/before`} className={buttonVariants()}>
            Begin diagnostic <ArrowRight />
          </Link>
        }
      />
    );

  return <TutorFlow key={run.before.submittedAt} topic={t.topic} slug={slug} />;
}

function TutorFlow({ topic, slug }: { topic: string; slug: string }) {
  const { runs } = useSession();
  const run = runs[topic]!;
  const { quiz, answers } = run.before!;

  const wrong = useMemo(
    () => quiz.questions.filter((q) => !isCorrect(q, answers[q.id])),
    [quiz, answers]
  );
  const firstCorrect = quiz.questions.find((q) => isCorrect(q, answers[q.id]));

  // The current step survives a refresh of this tab; a finished session resumes on its summary.
  const storeKey = `mentora.tutor.${topic}.${run.before!.submittedAt}`;
  const [storedPhase, setStoredPhase] = useStoredState<Phase>(
    `${storeKey}.phase`,
    wrong.length > 0 ? { kind: "review", i: 0 } : { kind: "explain" }
  );
  const root = useRef<HTMLDivElement>(null);
  const setPhase = (p: Phase) => {
    setStoredPhase(p);
    scrollIntoViewTop(root.current);
  };
  const [solved, setSolved] = useStoredState<{ q: QuizQuestion; answer: string } | null>(`${storeKey}.solved`, null);
  const explainTarget = firstCorrect ? { q: firstCorrect, answer: answers[firstCorrect.id] } : solved;
  const phase: Phase =
    run.tutorDone ||
    (storedPhase.kind === "review" && !wrong[storedPhase.i]) ||
    (storedPhase.kind === "explain" && !explainTarget)
      ? { kind: "done" }
      : storedPhase;

  const finish = () => {
    session.patchRun(topic, { tutorDone: true });
    setPhase({ kind: "done" });
  };
  const afterReview = () => (explainTarget ? setPhase({ kind: "explain" }) : finish());

  const steps = [...wrong.map((_, i) => `Review ${i + 1}`), "Explain", "Final check"];
  const current =
    phase.kind === "review" ? phase.i : phase.kind === "explain" ? wrong.length : wrong.length + 1;

  return (
    <div ref={root}>
      <div className="flex flex-col gap-6 border-b border-stone/60 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-4">
          <div>
            <Eyebrow accent>Tutor · {topic}</Eyebrow>
            <p className="type-small mt-2 text-ash">
              {wrong.length === 0
                ? "You answered everything correctly. Now show that you understand why."
                : `${wrong.length} ${wrong.length === 1 ? "question" : "questions"} to review, then explain your reasoning.`}
            </p>
          </div>
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-2" aria-label="Session steps">
            {steps.map((s, i) => (
              <li
                key={s}
                aria-current={i === current ? "step" : undefined}
                className={cn(
                  "type-label flex items-center gap-2 transition-colors duration-500",
                  i === current ? "text-ivory" : i < current ? "text-champagne" : "text-ash"
                )}
              >
                <span aria-hidden className="relative grid size-3 place-items-center">
                  {i === current && (
                    <motion.span
                      layoutId="tutor-step"
                      className="absolute inset-0 rounded-full border border-ivory/60"
                      transition={{ duration: DURATION.ui + 0.1, ease: EASE }}
                    />
                  )}
                  <span
                    className={cn(
                      "size-1.5 rounded-full transition-colors duration-500",
                      i === current ? "bg-ivory" : i < current ? "bg-champagne" : "bg-stone"
                    )}
                  />
                </span>
                {s}
                {i < steps.length - 1 && (
                  <span aria-hidden className="relative ml-1 h-px w-5 overflow-hidden bg-stone/70">
                    <motion.span
                      className="absolute inset-0 origin-left bg-champagne"
                      initial={false}
                      animate={{ scaleX: i < current ? 1 : 0 }}
                      transition={{ duration: DURATION.reveal, ease: EASE }}
                    />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
        <div className="flex flex-col items-start gap-2 lg:items-end">
          <span className="type-label text-ash">Tutoring language</span>
          <LanguageSwitch />
        </div>
      </div>

      <DemoNotice className="mt-6" kind="ai" />

      <AnimatePresence mode="wait">
        <motion.div
          key={phase.kind === "review" ? `r${phase.i}` : phase.kind}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: DURATION.ui, ease: EASE }}
          className="mt-10 md:mt-14"
        >
          {phase.kind === "review" && (
            <HintReview
              storeKey={`${storeKey}.q${phase.i}`}
              topic={topic}
              question={wrong[phase.i]}
              wrongAnswer={answers[wrong[phase.i].id]}
              index={phase.i}
              total={wrong.length}
              onSolved={(q, answer) => setSolved((s) => s ?? { q, answer })}
              onNext={() =>
                phase.i + 1 < wrong.length ? setPhase({ kind: "review", i: phase.i + 1 }) : afterReview()
              }
            />
          )}
          {phase.kind === "explain" && explainTarget && (
            <ExplainBack topic={topic} question={explainTarget.q} studentAnswer={explainTarget.answer} onDone={finish} />
          )}
          {phase.kind === "done" && <TutorDone topic={topic} slug={slug} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function TutorDone({ topic, slug }: { topic: string; slug: string }) {
  const { runs } = useSession();
  const run = runs[topic];

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <Eyebrow accent>Tutoring complete</Eyebrow>
        <h1 className="type-h1 mt-5">
          Ready for
          <br />
          <em className="text-champagne">the final check.</em>
        </h1>
        <p className="type-body mt-6 max-w-md text-ash">
          Three new questions on the same skills. They are different from your diagnostic,
          so the result shows what you have actually learned.
        </p>
        <Link href={`/assessment/${slug}/after`} className={buttonVariants({ size: "lg", className: "mt-10" })}>
          Take the final quiz <ArrowRight />
        </Link>
      </div>
      <RevealGroup delay={0.2} className="self-end border-t border-stone/60 lg:col-span-4 lg:col-start-9">
        <dl>
          <RevealItem className="flex items-center justify-between border-b border-stone/60 py-4">
            <dt className="type-label text-ash">Diagnostic score</dt>
            <dd className="type-metric text-ivory">
              <CountUp value={run?.before?.score ?? 0} delay={0.3} />/{run?.before?.quiz.questions.length ?? 3}
            </dd>
          </RevealItem>
          <RevealItem className="flex items-center justify-between border-b border-stone/60 py-4">
            <dt className="type-label text-ash">Highest hint level</dt>
            <dd className="type-metric text-ivory">
              <CountUp value={run?.maxHintLevel ?? 0} delay={0.4} />/3
            </dd>
          </RevealItem>
          <RevealItem className="flex items-center justify-between gap-4 border-b border-stone/60 py-4">
            <dt className="type-label text-ash">Explanation</dt>
            <dd>
              {run?.verdict ? <VerdictBadge verdict={run.verdict} /> : <span className="type-small text-ash">Not assessed</span>}
            </dd>
          </RevealItem>
        </dl>
      </RevealGroup>
    </div>
  );
}
