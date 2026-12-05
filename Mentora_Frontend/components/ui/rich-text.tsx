import { cn } from "@/lib/utils";

/**
 * Renders question / hint text.
 * - `inline code` spans → <code>.
 * - Text after the first blank line ("\n\n") is a code snippet (quizzes.json C/Python questions)
 *   → a monospace block that keeps its line breaks. A <span> styled as a block element, so it stays valid inside <h1>.
 */
export function RichText({ text, className }: { text: string; className?: string }) {
  const split = text.indexOf("\n\n");
  if (split !== -1) {
    const prose = text.slice(0, split);
    const code = text.slice(split + 2).replace(/^\n+|\s+$/g, "");
    return (
      <span className={className}>
        <InlineText text={prose} />
        <span
          lang="en"
          className="mt-4 block overflow-x-auto whitespace-pre rounded-md border border-stone/60 bg-graphite px-4 py-3 font-mono text-[0.9375rem] leading-relaxed tracking-normal text-ivory"
        >
          {code}
        </span>
      </span>
    );
  }
  return <InlineText text={text} className={className} />;
}

function InlineText({ text, className }: { text: string; className?: string }) {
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
