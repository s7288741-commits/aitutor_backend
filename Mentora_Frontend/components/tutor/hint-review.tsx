"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Lock } from "lucide-react";
import { OptionList } from "@/components/quiz/option-list";
import { ErrorState, LoadingState } from "@/components/state/states";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/label";
import { RichText } from "@/components/ui/rich-text";
import { useT } from "@/lib/i18n";
import { session, useSession } from "@/lib/session";
import { useAsync } from "@/lib/use-async";
import { useStoredState } from "@/lib/use-stored-state";
import { DURATION, EASE } from "@/lib/motion";
import { api, isCorrect } from "@/services/api";
import type { QuizQuestion } from "@/types/api";
import { cn } from "@/lib/utils";

export function HintReview({
  storeKey,
  topic,
  question,
  wrongAnswer,
  index,
  total,
  onSolved,
  onNext,
}: {
  /** sessionStorage key: hint level, tries and result survive a refresh. */
  storeKey: string;
  topic: string;
  question: QuizQuestion;
  wrongAnswer: string;
  index: number;
  total: number;
  onSolved: (q: QuizQuestion, answer: string) => void;
  onNext: () => void;
}) {
  const { studentId, language } = useSession();
  const { t, lang } = useT();
  const [open, setOpen] = useStoredState(`${storeKey}.open`, 1);
  const [choice, setChoice] = useStoredState<string | undefined>(`${storeKey}.choice`, undefined);
  const [result, setResult] = useStoredState<"correct" | "wrong" | null>(`${storeKey}.result`, null);
  const [tried, setTried] = useStoredState<string[]>(`${storeKey}.tried`, [wrongAnswer]);
  const isLast = index + 1 === total;

  const hints = useAsync(async () => {
    const res = await api.getHints({
      student_id: studentId!,
      topic,
      question: question.question,
      wrong_answer: wrongAnswer,
      correct_answer: question.correct_answer, // sent to the AI only, never rendered
      language,
    });
    const prev = session.get().runs[topic]?.maxHintLevel ?? 0;
    session.patchRun(topic, { maxHintLevel: Math.max(prev, 1) });
    return res;
  }, `${question.id}|${language}`);

  const moreHelp = () => {
    const level = (open + 1) as 2 | 3;
    setOpen(level);
    const prev = session.get().runs[topic]?.maxHintLevel ?? 0;
    session.patchRun(topic, { maxHintLevel: Math.max(prev, level) });
    // Tracking must not block the student; one quiet retry on failure.
    const body = { student_id: studentId!, topic, level };
    api.trackHintLevel(body).catch(() => api.trackHintLevel(body).catch(() => {}));
  };

  const check = () => {
    if (!choice) return;
    if (isCorrect(question, choice)) {
      setResult("correct");
      onSolved(question, choice);
    } else {
      setResult("wrong");
      setTried((prev) => (prev.includes(choice) ? prev : [...prev, choice]));
      setChoice(undefined);
    }
  };

  const marks = Object.fromEntries(tried.map((x) => [x, "wrong" as const]));
  const canMoveOn = result === "correct" || open === 3;

  return (
    <div lang={lang} className="grid gap-12 lg:grid-cols-12 lg:gap-16">
      {/* ---------- Question ---------- */}
      <div className="lg:col-span-7">
        <Eyebrow>{t.review(index + 1, total)}</Eyebrow>
        <h1 lang="en" className="type-h2 mt-4">
          <RichText text={question.question} />
        </h1>
        <p className="type-small mt-4 max-w-prose text-ash">{t.instruction}</p>

        <div className="mt-8" lang="en">
          <OptionList
            name={`retry-${question.id}`}
            options={question.options}
            value={choice}
            onChange={(v) => {
              setChoice(v);
              if (result === "wrong") setResult(null);
            }}
            disabled={result === "correct"}
            solved={result === "correct" ? choice : undefined}
            marks={marks}
            earlierLabel={t.earlier}
            earlierLang={lang}
          />
        </div>

        <div aria-live="polite" className="min-h-6">
          <AnimatePresence mode="wait">
            {result && (
              <motion.p
                key={result + tried.length}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: DURATION.ui, ease: EASE }}
                className={cn("type-small mt-5", result === "correct" ? "text-sage" : "text-clay")}
              >
                {result === "correct" ? t.correct : open < 3 ? t.wrongMore : t.wrongLast}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-stone/60 pt-6">
          {result !== "correct" && (
            <Button onClick={check} disabled={!choice}>
              {t.check}
            </Button>
          )}
          {canMoveOn && (
            <Button variant={result === "correct" ? "primary" : "ghost"} onClick={onNext}>
              {result === "correct" ? (isLast ? t.continue : t.nextQuestion) : t.moveOn}
              <ArrowRight />
            </Button>
          )}
        </div>
      </div>

      {/* ---------- Hint ladder ---------- */}
      <aside className="lg:col-span-5" aria-label={t.ladder}>
        <div className="flex items-baseline justify-between">
          <Eyebrow accent>{t.ladder}</Eyebrow>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={open}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="type-metric text-sm text-ash"
            >
              {t.levelOf(open)}
            </motion.span>
          </AnimatePresence>
        </div>
        {/* Ladder meter: fills one third per level opened. */}
        <span aria-hidden className="mt-3 block h-px overflow-hidden bg-stone/60">
          <motion.span
            className="block h-full origin-left bg-champagne"
            initial={false}
            animate={{ scaleX: hints.data ? open / 3 : 0 }}
            transition={{ duration: DURATION.reveal, ease: EASE }}
          />
        </span>

        <div className="mt-5">
          {hints.loading && (
            <div className="surface px-6 py-2">
              <LoadingState label={t.thinking} className="py-6" />
            </div>
          )}
          {hints.error && (
            <ErrorState title="Hints could not be loaded" message={hints.error.message} onRetry={hints.retry} />
          )}
          {hints.data && (
            <motion.div
              className="space-y-2.5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.ui + 0.1, ease: EASE }}
            >
              {hints.data.status !== "ok" && (
                <p className="type-small text-amber">
                  {hints.data.status === "fallback" ? t.hintFallback : t.hintGibberish}
                </p>
              )}
              {t.levels.map((title, i) => {
                const level = i + 1;
                const visible = level <= open;
                return (
                  <div
                    key={level}
                    className={cn(
                      "overflow-hidden rounded-lg border transition-colors duration-500",
                      visible ? "border-stone bg-charcoal" : "border-stone/40 bg-transparent"
                    )}
                  >
                    <div className="flex items-center justify-between gap-4 px-5 pt-4 pb-3">
                      <span
                        className={cn(
                          "type-label transition-colors duration-500",
                          visible ? "text-champagne" : "text-ash"
                        )}
                      >
                        {t.level} {level} · {title}
                      </span>
                      <AnimatePresence initial={false}>
                        {!visible && (
                          <motion.span
                            exit={{ opacity: 0, scale: 0.6, rotate: -20 }}
                            transition={{ duration: 0.25, ease: EASE }}
                          >
                            <Lock className="size-3.5 text-ash" aria-label="Locked" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                    <AnimatePresence initial={false}>
                      {visible && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          transition={{ duration: DURATION.ui + 0.2, ease: EASE }}
                        >
                          <motion.p
                            initial={{ y: 6 }}
                            animate={{ y: 0 }}
                            transition={{ duration: DURATION.ui + 0.2, ease: EASE, delay: 0.08 }}
                            className="type-body px-5 pb-5 text-ivory/90"
                          >
                            <RichText text={hints.data!.hints[i]} />
                          </motion.p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
              {hints.data.guiding_question && (
                <p className="type-small border-l border-champagne/60 pl-4 text-ash">{hints.data.guiding_question}</p>
              )}
              <div className="flex min-h-11 items-center justify-between gap-4 pt-3">
                {open < 3 && result !== "correct" ? (
                  <Button variant="secondary" onClick={moreHelp}>
                    {t.moreHelp}
                  </Button>
                ) : (
                  <span className="type-small text-ash">
                    {result === "correct" ? t.solvedWith(open) : t.allOpen}
                  </span>
                )}
                {hints.data.cached && <span className="type-label text-[0.625rem] text-ash">{t.savedHint}</span>}
              </div>
            </motion.div>
          )}
        </div>
      </aside>
    </div>
  );
}
