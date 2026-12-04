"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { EASE } from "@/lib/motion";
import { RichText } from "@/components/ui/rich-text";
import { cn } from "@/lib/utils";

type Mark = "wrong" | undefined;

/** Accessible single-choice list: native radios (arrow keys work), full-width 56px+ rows. */
export function OptionList({
  name,
  options,
  value,
  onChange,
  disabled,
  marks,
  solved,
  earlierLabel = "Your earlier answer",
  earlierLang,
}: {
  name: string;
  options: string[];
  value: string | undefined;
  onChange: (v: string) => void;
  disabled?: boolean;
  /** Per-option annotation, e.g. the student's earlier wrong answers. */
  marks?: Record<string, Mark>;
  /** The option the student just solved with (shown in sage). Never the answer key. */
  solved?: string;
  earlierLabel?: string;
  earlierLang?: string;
}) {
  return (
    <fieldset className="space-y-2.5" disabled={disabled}>
      <legend className="sr-only">Answer options</legend>
      {options.map((opt, i) => {
        const checked = value === opt;
        const isSolved = solved === opt;
        const mark = marks?.[opt];
        return (
          <label
            key={opt}
            className={cn(
              "group relative flex min-h-14 cursor-pointer items-center gap-4 rounded-lg border px-4 py-3",
              "transition-[border-color,background-color,translate,scale] duration-300 ease-editorial",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-champagne",
              isSolved
                ? "border-sage/70 bg-sage/10"
                : checked
                  ? "translate-x-1 border-champagne bg-graphite"
                  : mark === "wrong"
                    ? "border-clay/35 bg-charcoal"
                    : "border-stone/70 bg-charcoal hover:border-ash/60 hover:bg-graphite/50 active:scale-[0.995]",
              disabled && !isSolved && "cursor-not-allowed opacity-60",
              disabled && isSolved && "cursor-default"
            )}
          >
            <input
              type="radio"
              name={name}
              value={opt}
              checked={checked}
              onChange={() => onChange(opt)}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full border font-mono text-xs transition-colors duration-200",
                isSolved
                  ? "border-sage bg-sage text-obsidian"
                  : checked
                    ? "border-champagne bg-champagne text-obsidian"
                    : "border-stone text-ash group-hover:text-ivory"
              )}
            >
              {checked || isSolved ? (
                <motion.span
                  key="check"
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  <Check className="size-3.5" />
                </motion.span>
              ) : (
                String.fromCharCode(65 + i)
              )}
            </span>
            <RichText text={opt} className="flex-1 text-[0.9375rem] leading-snug text-ivory" />
            {mark === "wrong" && !checked && (
              <span lang={earlierLang} className="type-label shrink-0 text-[0.625rem] text-clay">
                {earlierLabel}
              </span>
            )}
          </label>
        );
      })}
    </fieldset>
  );
}
