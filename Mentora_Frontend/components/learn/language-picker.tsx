"use client";

import { motion } from "motion/react";
import { DURATION, EASE } from "@/lib/motion";
import { LANGUAGES } from "@/types/api";
import { session, useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const NATIVE: Record<string, string> = {
  English: "English",
  Hinglish: "Hinglish",
  Hindi: "हिन्दी",
  Marathi: "मराठी",
};

export function LanguagePicker({ className }: { className?: string }) {
  const { language } = useSession();
  return (
    <div
      role="radiogroup"
      aria-label="Tutoring language"
      className={cn("grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-stone/60 bg-stone/60 sm:grid-cols-4", className)}
    >
      {LANGUAGES.map((l) => {
        const on = l === language;
        return (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => session.setLanguage(l)}
            aria-label={l}
            lang={l === "Hindi" ? "hi" : l === "Marathi" ? "mr" : undefined}
            className={cn(
              "relative flex h-16 flex-col items-start justify-center gap-0.5 bg-charcoal px-4 text-left transition-colors duration-200",
              on ? "text-ivory" : "text-ash hover:bg-graphite/60 hover:text-ivory"
            )}
          >
            {on && (
              <motion.span
                layoutId="language-picker"
                aria-hidden
                className="absolute inset-0 bg-graphite"
                transition={{ duration: DURATION.ui, ease: EASE }}
              >
                <span className="absolute inset-x-0 bottom-0 h-px bg-champagne" />
              </motion.span>
            )}
            <span className="relative text-[0.9375rem]">{NATIVE[l]}</span>
            <span
              lang="en"
              className={cn(
                "type-label relative text-[0.625rem] transition-colors duration-300",
                on ? "text-champagne" : "text-ash/70"
              )}
            >
              {on ? "Selected" : l}
            </span>
          </button>
        );
      })}
    </div>
  );
}
