"use client";

import { motion } from "motion/react";
import { EASE } from "@/lib/motion";
import { LANGUAGES } from "@/types/api";
import { session, useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const SHORT: Record<string, { label: string; lang?: string }> = {
  English: { label: "English" },
  Hinglish: { label: "Hinglish" },
  Hindi: { label: "हिन्दी", lang: "hi" },
  Marathi: { label: "मराठी", lang: "mr" },
};

/** Compact in-session language switch (tutor, quiz). */
export function LanguageSwitch({ className }: { className?: string }) {
  const { language } = useSession();
  return (
    <div
      role="radiogroup"
      aria-label="Tutoring language"
      className={cn("inline-flex rounded-md border border-stone/60 bg-charcoal p-0.5", className)}
    >
      {LANGUAGES.map((l) => {
        const on = l === language;
        return (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={l}
            lang={SHORT[l].lang}
            onClick={() => session.setLanguage(l)}
            className={cn(
              "relative h-9 rounded-sm px-3 text-[0.8125rem] transition-colors duration-150",
              on ? "text-ivory" : "text-ash hover:text-ivory"
            )}
          >
            {on && (
              <motion.span
                layoutId="lang-switch"
                className="absolute inset-0 rounded-sm bg-graphite"
                transition={{ duration: 0.35, ease: EASE }}
              />
            )}
            <span className="relative">{SHORT[l].label}</span>
          </button>
        );
      })}
    </div>
  );
}
