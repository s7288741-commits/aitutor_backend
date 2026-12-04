"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { LoadingState } from "@/components/state/states";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Eyebrow, FieldHint, Label } from "@/components/ui/label";
import { RichText } from "@/components/ui/rich-text";
import { VerdictBadge } from "@/components/ui/verdict-badge";
import { useT } from "@/lib/i18n";
import { session, useSession } from "@/lib/session";
import { DURATION, EASE } from "@/lib/motion";
import { api } from "@/services/api";
import type { ExplainResponse, QuizQuestion } from "@/types/api";

const MIN_WORDS = 3;

export function ExplainBack({
  topic,
  question,
  studentAnswer,
  onDone,
}: {
  topic: string;
  question: QuizQuestion;
  /** The option the student chose (correct). The answer key itself is never rendered. */
  studentAnswer: string;
  onDone: () => void;
}) {
  const { studentId, language } = useSession();
  const { t, lang } = useT();
  const [text, setText] = useState("");
  const [validation, setValidation] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExplainResponse | null>(null);

  const words = text.trim().split(/\s+/).filter(Boolean).length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return setValidation(t.emptyExplanation);
    if (words < MIN_WORDS) return setValidation(t.shortExplanation);
    setValidation(null);
    setError(null);
    setPending(true);
    try {
      const res = await api.explain({
        student_id: studentId!,
        topic,
        question: question.question,
        correct_answer: question.correct_answer, // sent to the AI only, never rendered
        student_explanation: text.trim(),
        language,
      });
      // A fallback reply means the AI never read the explanation: record no verdict.
      if (res.status !== "fallback") session.patchRun(topic, { verdict: res.verdict });
      setResult(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  };

  return (
    <div lang={lang} className="grid gap-12 lg:grid-cols-12 lg:gap-16">
      <div className="lg:col-span-5">
        <Eyebrow accent>{t.explainEyebrow}</Eyebrow>
        <h1 className="type-h1 mt-5">
          {t.explainTitle[0]}
          <br />
          <em className="text-champagne">{t.explainTitle[1]}</em>
        </h1>
        <p className="type-body mt-6 max-w-sm text-ash">{t.explainBody}</p>
      </div>

      <div className="lg:col-span-7">
        <div className="surface p-6 md:p-8">
          <Eyebrow>{t.question}</Eyebrow>
          <p lang="en" className="type-h3 mt-3 text-ivory">
            <RichText text={question.question} />
          </p>
          <p className="type-small mt-4 text-ash">
            {t.yourAnswer}: <RichText text={studentAnswer} className="text-ivory" />
          </p>
        </div>

        <AnimatePresence mode="wait">
          {!result ? (
            <motion.form
              key="form"
              onSubmit={submit}
              noValidate
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: DURATION.ui, ease: EASE }}
              className="mt-8 space-y-3"
            >
              <Label htmlFor="explanation" className="text-[0.9375rem] leading-snug">
                {t.explainPrompt}
              </Label>
              <Textarea
                id="explanation"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setValidation(null);
                }}
                placeholder={t.placeholder}
                aria-invalid={!!validation}
                aria-describedby="explain-hint"
                disabled={pending}
                maxLength={1200}
              />
              <div id="explain-hint" className="flex items-start justify-between gap-4">
                {validation ? (
                  <FieldHint tone="error" role="alert">
                    {validation}
                  </FieldHint>
                ) : (
                  <FieldHint>{t.explainHelper}</FieldHint>
                )}
                <span className="type-metric shrink-0 text-xs text-ash">{t.words(words)}</span>
              </div>
              {error && (
                <FieldHint tone="error" role="alert">
                  {error} {t.stillHere}
                </FieldHint>
              )}
              {pending ? (
                <LoadingState label={t.reading} className="py-4" />
              ) : (
                <div className="pt-3">
                  <Button type="submit">{error ? t.tryAgain : t.submitExplanation}</Button>
                </div>
              )}
            </motion.form>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: DURATION.ui, ease: EASE }}
              className="mt-8"
              aria-live="polite"
            >
              {result.status !== "fallback" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: DURATION.ui, ease: EASE, delay: 0.1 }}
                  className="origin-left"
                >
                  <VerdictBadge verdict={result.verdict} label={t.verdict[result.verdict]} />
                </motion.div>
              )}
              {result.status !== "ok" && (
                <p className="type-small mt-4 text-amber first:mt-0">
                  {result.status === "gibberish" ? t.gibberish : t.busy}
                </p>
              )}
              {result.feedback && (
                <p className="mt-5 max-w-prose text-lg leading-relaxed text-ivory/90">{result.feedback}</p>
              )}
              <blockquote className="type-small mt-6 border-l border-stone pl-4 text-ash">
                &ldquo;{text.trim()}&rdquo;
              </blockquote>
              <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-stone/60 pt-6">
                {result.verdict === "understood" && result.status !== "fallback" ? (
                  <Button onClick={onDone}>
                    {t.continue} <ArrowRight />
                  </Button>
                ) : (
                  <>
                    <Button onClick={() => setResult(null)}>
                      {result.verdict === "partial" ? t.addDetail : t.explainAgain}
                    </Button>
                    <Button variant="ghost" onClick={onDone}>
                      {t.continueAnyway} <ArrowRight />
                    </Button>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
