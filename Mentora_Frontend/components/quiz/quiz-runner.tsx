"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Minus } from "lucide-react";
import { CountUp } from "@/components/motion/count-up";
import { revealItem } from "@/components/motion/reveal";
import { OptionList } from "@/components/quiz/option-list";
import { EmptyState, ErrorState, LoadingState } from "@/components/state/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { Eyebrow, FieldHint } from "@/components/ui/label";
import { RichText } from "@/components/ui/rich-text";
import { useT } from "@/lib/i18n";
import { session, useSession } from "@/lib/session";
import { useTopic } from "@/lib/topics";
import { useAsync } from "@/lib/use-async";
import { DURATION, EASE, STAGGER, scrollIntoViewTop } from "@/lib/motion";
import { useStoredState } from "@/lib/use-stored-state";
import { api, isCorrect } from "@/services/api";
import type { Quiz, Stage } from "@/types/api";
import { cn } from "@/lib/utils";

const COPY = {
  before: { eyebrow: "Diagnostic", loading: "Preparing your diagnostic" },
  after: { eyebrow: "Final check", loading: "Preparing new questions" },
};

export function QuizRunner({ slug, stage }: { slug: string; stage: Stage }) {
  const t = useTopic(slug);
  const { runs } = useSession();
  const [confirmed, setConfirmed] = useState(false);
  const [mountedAt] = useState(() => Date.now());
  const run = t.topic ? runs[t.topic] : undefined;

  // The final check needs a diagnostic to compare against.
  const missingBefore = stage === "after" && !!t.topic && !run?.before;
  // Starting a new diagnostic replaces the current attempt: ask first.
  // (Attempts saved after this page opened are the one just taken, so no prompt.)
  const needsConfirm =
    stage === "before" && !!run?.before && run.before.submittedAt < mountedAt && !confirmed;
  const canLoad = !!t.topic && !missingBefore && !needsConfirm;

  const quiz = useAsync(() => api.getQuiz(t.topic!, stage), canLoad ? `${t.topic}|${stage}` : null);

  if (t.loading) return <LoadingState label={COPY[stage].loading} />;
  if (t.error) return <ErrorState title="Subject unavailable" message={t.error.message} onRetry={t.retry} />;
  if (missingBefore)
    return (
      <EmptyState
        eyebrow={t.topic!}
        title="Take the diagnostic first."
        body="The final check measures what changed since your diagnostic, so it needs a starting score."
        action={
          <Link href={`/assessment/${slug}/before`} className={buttonVariants()}>
            Begin diagnostic <ArrowRight />
          </Link>
        }
      />
    );
  if (needsConfirm)
    return (
      <div className="surface-raised p-6 md:p-10">
        <Eyebrow accent>New attempt · {t.topic}</Eyebrow>
        <h1 className="type-h2 mt-4">Start this subject again?</h1>
        <p className="type-body mt-4 max-w-prose text-ash">
          A new diagnostic replaces your current attempt
          {run?.after ? ` (diagnostic ${run.before!.score}/3, final ${run.after.score}/3)` : ` (diagnostic ${run!.before!.score}/3)`}.
          Your new results will be measured from this fresh start.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={() => setConfirmed(true)}>Start a new attempt</Button>
          <Link href={`/learn/${slug}`} className={buttonVariants({ variant: "secondary" })}>
            Keep current attempt
          </Link>
        </div>
      </div>
    );
  if (quiz.loading) return <LoadingState label={COPY[stage].loading} />;
  if (quiz.error || !quiz.data)
    return <ErrorState title="The quiz could not be loaded" message={quiz.error?.message} onRetry={quiz.retry} />;
  if (quiz.data.questions.length === 0)
    return <ErrorState title="This quiz has no questions yet" onRetry={quiz.retry} />;

  return <QuizFlow key={`${t.topic}|${stage}`} quiz={quiz.data} slug={slug} stage={stage} />;
}

function QuizFlow({ quiz, slug, stage }: { quiz: Quiz; slug: string; stage: Stage }) {
  const { studentId, runs } = useSession();
  const { t, lang } = useT();
  // An unfinished attempt survives a refresh of this tab.
  const [progress, setProgress, clearProgress] = useStoredState<{ index: number; answers: Record<string, string> }>(
    `mentora.quiz.${studentId}.${quiz.topic}.${stage}`,
    { index: 0, answers: {} }
  );
  const total = quiz.questions.length;
  const index = Math.min(progress.index, total - 1);
  const answers = progress.answers;
  const [dir, setDir] = useState(1);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const q = quiz.questions[index];
  const last = index === total - 1;
  const score = quiz.questions.filter((x) => isCorrect(x, answers[x.id])).length;
  const answered = quiz.questions.filter((x) => answers[x.id]).length;

  const root = useRef<HTMLDivElement>(null);
  const go = (step: 1 | -1) => {
    setDir(step);
    setProgress((p) => ({ ...p, index: p.index + step }));
    scrollIntoViewTop(root.current);
  };

  const submit = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      await api.submit({ student_id: studentId!, topic: quiz.topic, stage, score });
      session.saveStage(quiz.topic, stage, { quiz, answers, score, submittedAt: Date.now() });
      clearProgress();
      setDone(true);
      scrollIntoViewTop(root.current);
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    const before = runs[quiz.topic]?.before?.score;
    return (
      <div ref={root}>
        <QuizSummary quiz={quiz} answers={answers} score={score} slug={slug} stage={stage} before={before} />
      </div>
    );
  }

  return (
    <div ref={root} lang={lang}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <Eyebrow accent>{stage === "before" ? t.diagnostic : t.final}</Eyebrow>
          <p lang="en" className="type-h3 mt-2 text-ivory">{quiz.topic}</p>
        </div>
        <p className="type-metric flex items-baseline text-sm text-ash" aria-live="polite">
          <span className="relative inline-block h-[1.2em] w-[2ch] overflow-hidden">
            <AnimatePresence initial={false} custom={dir}>
              <motion.span
                key={index}
                custom={dir}
                className="absolute inset-0 text-ivory"
                initial={{ y: `${dir * 100}%` }}
                animate={{ y: "0%" }}
                exit={{ y: `${dir * -100}%` }}
                transition={{ duration: DURATION.ui, ease: EASE }}
              >
                {String(index + 1).padStart(2, "0")}
              </motion.span>
            </AnimatePresence>
          </span>
          <span className="ml-1.5">/ {String(total).padStart(2, "0")}</span>
        </p>
      </div>

      {/* Progress: one segment per question; the fill slides between them. */}
      <div
        className="relative mt-5 grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }}
        role="progressbar"
        aria-label="Questions answered"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={answered}
      >
        {quiz.questions.map((x, i) => (
          <span key={x.id} className="relative h-0.5 overflow-hidden rounded-full bg-stone">
            <motion.span
              className="absolute inset-0 origin-left rounded-full bg-ivory/55"
              initial={false}
              animate={{ scaleX: answers[x.id] ? 1 : 0 }}
              transition={{ duration: DURATION.ui + 0.1, ease: EASE }}
            />
            {i === index && (
              <motion.span
                layoutId="quiz-current"
                className="absolute inset-0 rounded-full bg-champagne"
                transition={{ duration: DURATION.ui, ease: EASE }}
              />
            )}
          </span>
        ))}
      </div>

      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.div
          key={q.id}
          custom={dir}
          variants={{
            enter: (d: number) => ({ opacity: 0, x: d * 28 }),
            center: { opacity: 1, x: 0 },
            exit: (d: number) => ({ opacity: 0, x: d * -20 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: DURATION.ui, ease: EASE }}
          className="mt-12 md:mt-16"
        >
          <h1 lang="en" className="type-h2 max-w-[28ch]">
            <RichText text={q.question} />
          </h1>
          <div lang="en" className="mt-10 max-w-3xl">
            <OptionList
              name={q.id}
              options={q.options}
              value={answers[q.id]}
              onChange={(v) => setProgress((p) => ({ ...p, answers: { ...p.answers, [q.id]: v } }))}
              disabled={saving}
            />
          </div>
        </motion.div>
      </AnimatePresence>

      {saveError && (
        <FieldHint tone="error" className="mt-6" role="alert">
          Your answers could not be saved: {saveError} Please try again.
        </FieldHint>
      )}

      <div className="mt-10 flex max-w-3xl items-center justify-between gap-4 border-t border-stone/60 pt-6">
        <Button variant="ghost" onClick={() => go(-1)} disabled={index === 0 || saving}>
          <ArrowLeft />
          {t.back}
        </Button>
        {last ? (
          <Button onClick={submit} disabled={!answers[q.id] || saving}>
            {saving ? t.saving : t.submit}
          </Button>
        ) : (
          <Button onClick={() => go(1)} disabled={!answers[q.id]}>
            {t.next}
            <ArrowRight />
          </Button>
        )}
      </div>
    </div>
  );
}

function QuizSummary({
  quiz,
  answers,
  score,
  slug,
  stage,
  before,
}: {
  quiz: Quiz;
  answers: Record<string, string>;
  score: number;
  slug: string;
  stage: Stage;
  before?: number;
}) {
  const total = quiz.questions.length;
  const wrong = total - score;
  const isBefore = stage === "before";

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DURATION.reveal, ease: EASE }}>
      <Eyebrow accent>{isBefore ? "Diagnostic complete" : "Final check complete"}</Eyebrow>
      <div className="mt-6 flex items-end gap-6">
        <p className="type-metric text-[clamp(4.5rem,12vw,8rem)] leading-none text-ivory">
          <CountUp value={score} duration={0.9} delay={0.15} />
          <span className="text-ash">/{total}</span>
        </p>
        {!isBefore && before !== undefined && (
          <p className="type-small mb-3 text-ash">
            Diagnostic: {before}/{total}
            <br />
            <span className={score - before > 0 ? "text-champagne" : "text-ash"}>
              Change: {score - before > 0 ? "+" : ""}
              {score - before}
            </span>
          </p>
        )}
      </div>
      <p className="type-body mt-6 max-w-prose text-ash">
        {isBefore
          ? wrong > 0
            ? `You have a starting point. The tutor will now guide you through the ${wrong === 1 ? "question" : `${wrong} questions`} you missed, one hint at a time, without giving the answer away.`
            : "Every answer was correct. Next, the tutor will ask you to explain your reasoning, because a correct answer and understanding are not always the same thing."
          : "Your score is saved. Your results now bring together all three proofs of learning."}
      </p>

      <motion.ol
        className="mt-10 border-t border-stone/60"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: STAGGER * 1.5, delayChildren: 0.35 } } }}
      >
        {quiz.questions.map((q, i) => {
          const ok = isCorrect(q, answers[q.id]);
          return (
            <motion.li
              key={q.id}
              variants={revealItem}
              className="grid grid-cols-[2.5rem_1fr_auto] items-start gap-x-3 border-b border-stone/60 py-4"
            >
              <span className="type-metric pt-0.5 text-sm text-ash">{String(i + 1).padStart(2, "0")}</span>
              <RichText text={q.question} className="text-[0.9375rem] text-ivory/90" />
              <span className={cn("type-label inline-flex items-center gap-1.5 pt-1", ok ? "text-sage" : "text-clay")}>
                {ok ? <Check className="size-3.5" /> : <Minus className="size-3.5" />}
                {ok ? "Correct" : "Review"}
              </span>
            </motion.li>
          );
        })}
      </motion.ol>

      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link
          href={isBefore ? `/tutor/${slug}` : `/results/${slug}`}
          className={buttonVariants({ size: "lg" })}
        >
          {isBefore ? "Continue to the tutor" : "See your three proofs"}
          <ArrowRight />
        </Link>
        <Link href="/dashboard" className={buttonVariants({ variant: "link", className: "text-sm text-ash" })}>
          Back to dashboard
        </Link>
      </div>
    </motion.div>
  );
}
