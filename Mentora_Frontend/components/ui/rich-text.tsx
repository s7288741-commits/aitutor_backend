import { cn } from "@/lib/utils";

/** Renders `inline code` spans inside question / hint text. Everything else is plain text. */
export function RichText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <span className={className}>
      {parts.map((p, i) =>
        p.startsWith("`") && p.endsWith("`") && p.length > 2 ? (
          <code
            key={i}
            className={cn(
              "rounded-xs border border-stone/60 bg-graphite px-[0.35em] py-[0.05em] font-mono text-[0.82em] text-ivory"
            )}
          >
            {p.slice(1, -1)}
          </code>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </span>
  );
}

/** lang attribute for AI text in the chosen language, so Devanagari typography applies. */
export const langAttr = (language: string) =>
  language === "Hindi" ? "hi" : language === "Marathi" ? "mr" : undefined;
