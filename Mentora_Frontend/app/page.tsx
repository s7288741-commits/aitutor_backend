import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Reveal, RevealGroup, RevealLines } from "@/components/motion/reveal";
import { RevealItem } from "@/components/motion/reveal-item";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Divider } from "@/components/ui/divider";
import { Eyebrow } from "@/components/ui/label";

const PROOFS = [
  {
    n: "01",
    title: "Score went up",
    body: "A diagnostic before teaching, and a different set of questions on the same skills afterwards. Improvement is measured, not assumed.",
    meta: "Before quiz → After quiz",
  },
  {
    n: "02",
    title: "Needed less help",
    body: "Help arrives in three deliberate steps. Mentora records the highest hint you opened, because independence is part of learning.",
    meta: "Hint level 0 – 3",
  },
  {
    n: "03",
    title: "Can explain why",
    body: "A correct answer is not the same as understanding. Students explain the idea in their own words, and the tutor evaluates the reasoning.",
    meta: "Understood · Partly · Not yet",
  },
];

const STEPS = [
  ["Diagnose", "Three questions reveal exactly where the gaps are."],
  ["Guide", "A wrong answer opens a hint ladder, never the answer itself."],
  ["Explain", "Put the concept into your own words and get feedback."],
  ["Reassess", "New questions on the same skills confirm what changed."],
];

const LADDER = [
  ["Level 1", "Gentle nudge", "A small clue that keeps you thinking for yourself."],
  ["Level 2", "Concept guidance", "The underlying idea, explained without the answer."],
  ["Level 3", "Similar example", "A worked example you can map back onto the question."],
];

export default function Landing() {
  return (
    <main className="flex-1">
      {/* ---------- Hero ---------- */}
      <section className="relative pt-36 pb-24 md:pt-44 lg:pb-32">
        <Container className="grid gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-9">
            <Reveal>
              <Eyebrow accent>Adaptive AI tutor · For college learners</Eyebrow>
            </Reveal>
            <RevealLines
              className="type-display mt-8"
              lines={[
                "A tutor that",
                <span key="2" className="pl-[0.6em] md:pl-[1.4em]">proves you</span>,
                <em key="3" className="text-champagne">understood.</em>,
              ]}
              delay={0.1}
            />
          </div>

          <Reveal delay={0.55} className="flex flex-col justify-end lg:col-span-3 lg:pb-4">
            <p className="type-body max-w-sm text-ash">
              Mentora finds the gap, teaches through progressive hints, and then checks
              that you can explain the idea yourself.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>
                Start learning
                <ArrowRight />
              </Link>
              <Link
                href="/teacher"
                className={buttonVariants({ variant: "link", className: "text-sm text-ash" })}
              >
                Teacher insights
              </Link>
            </div>
          </Reveal>
        </Container>

        <Container className="mt-20 lg:mt-28">
          <Reveal delay={0.7}>
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-t border-stone/60 pt-5">
              <span className="type-label text-ash">Understand. Learn. Master.</span>
              <span className="type-label text-ash">English · Hinglish · हिन्दी · मराठी</span>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* ---------- Three proofs ---------- */}
      <section className="section-y">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-32">
              <Eyebrow>The difference</Eyebrow>
              <Reveal>
                <h2 className="type-h1 mt-5">
                  Three proofs
                  <br />
                  <em className="text-ash">of learning.</em>
                </h2>
              </Reveal>
              <Reveal delay={0.15}>
                <p className="type-body mt-6 max-w-sm text-ash">
                  Most tutors stop at the right answer. Mentora collects three independent
                  kinds of evidence that understanding actually happened.
                </p>
              </Reveal>
            </div>
          </div>

          <RevealGroup className="lg:col-span-7 lg:col-start-6">
            {PROOFS.map((p) => (
              <RevealItem
                key={p.n}
                className="grid grid-cols-[3.5rem_1fr] gap-x-4 border-t border-stone/60 py-10 last:border-b md:grid-cols-[6rem_1fr]"
              >
                <span className="type-metric pt-2 text-sm text-champagne">{p.n}</span>
                <div>
                  <h3 className="type-h2">{p.title}</h3>
                  <p className="type-body mt-4 max-w-prose text-ash">{p.body}</p>
                  <p className="type-label mt-6 text-ivory/70">{p.meta}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="section-y">
        <Container>
          <Divider label="How a session unfolds" />
          <RevealGroup className="mt-14 grid gap-px overflow-hidden rounded-lg border border-stone/60 bg-stone/60 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, body], i) => (
              <RevealItem key={title} className="flex min-h-64 flex-col justify-between bg-obsidian p-6 md:p-8">
                <span className="type-metric text-sm text-ash">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="type-h2">{title}</h3>
                  <p className="type-small mt-3 text-ash">{body}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ---------- Hint ladder ---------- */}
      <section className="section-y">
        <Container className="grid items-end gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow>The hint ladder</Eyebrow>
            <Reveal>
              <h2 className="type-h1 mt-5">
                Help, given
                <br />
                one step at a time.
              </h2>
            </Reveal>
            <Reveal delay={0.15}>
              <p className="type-body mt-6 max-w-sm text-ash">
                Each level is revealed only when you ask for it. The fewer you need, the
                more independently you are working.
              </p>
            </Reveal>
          </div>

          <RevealGroup className="space-y-3 lg:col-span-6 lg:col-start-7">
            {LADDER.map(([level, title, body], i) => (
              <RevealItem
                key={level}
                className="surface flex items-start gap-5 p-5 md:p-6"
                style={{ marginLeft: `${i * 8}%` }}
              >
                <span className="type-label shrink-0 pt-1 text-champagne">{level}</span>
                <div>
                  <p className="type-h3">{title}</p>
                  <p className="type-small mt-1 text-ash">{body}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ---------- Languages ---------- */}
      <section className="section-y">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Eyebrow>Multilingual</Eyebrow>
            <p className="type-body mt-5 max-w-xs text-ash">
              Hints and feedback arrive in the language you think in.
            </p>
          </div>
          <RevealGroup className="lg:col-span-8">
            {["English", "Hinglish", "हिन्दी", "मराठी"].map((l, i) => (
              <RevealItem
                key={l}
                className="flex items-baseline justify-between border-t border-stone/60 py-5 last:border-b"
              >
                <span lang={i === 2 ? "hi" : i === 3 ? "mr" : undefined} className="type-h1">
                  {l}
                </span>
                <span className="type-metric text-sm text-ash">{String(i + 1).padStart(2, "0")}</span>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ---------- Closing ---------- */}
      <section className="pt-16 pb-24 md:pt-24 md:pb-32">
        <Container>
          <div className="surface-raised relative overflow-hidden p-8 md:p-14">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
              <Reveal className="lg:col-span-8">
                <h2 className="type-h1">
                  Understand. Learn.
                  <br />
                  <em className="text-champagne">Master.</em>
                </h2>
              </Reveal>
              <Reveal delay={0.15} className="lg:col-span-4 lg:justify-self-end">
                <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>
                  Begin a session
                  <ArrowUpRight />
                </Link>
              </Reveal>
            </div>
          </div>
        </Container>
      </section>
    </main>
  );
}
