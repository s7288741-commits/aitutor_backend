import Link from "next/link";
import { Container } from "@/components/ui/container";

const LINKS = [
  ["Learn", "/dashboard"],
  ["Results", "/results"],
  ["Teacher insights", "/teacher"],
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-stone/60">
      <Container className="grid gap-10 py-12 md:grid-cols-12 md:py-16">
        <div className="md:col-span-5">
          <Link href="/" className="font-serif text-3xl leading-none text-ivory">
            Mentora<span className="text-champagne">.</span>
          </Link>
          <p className="type-small mt-4 max-w-xs text-ash">
            An adaptive AI tutor that proves learning: a better score, less help, and an
            explanation in your own words.
          </p>
        </div>
        <nav aria-label="Footer" className="md:col-span-3 md:col-start-7">
          <p className="type-label text-ash">Explore</p>
          <ul className="mt-4 space-y-2.5">
            {LINKS.map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="text-sm text-ivory/85 transition-colors hover:text-champagne">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="md:col-span-3">
          <p className="type-label text-ash">Languages</p>
          <p className="mt-4 text-sm leading-7 text-ivory/85">
            English · Hinglish · <span lang="hi">हिन्दी</span> · <span lang="mr">मराठी</span>
          </p>
        </div>
      </Container>
      <Container className="flex flex-wrap justify-between gap-3 border-t border-stone/40 py-6">
        <span className="type-small text-ash">Understand. Learn. Master.</span>
        <span className="type-small text-ash">Homingo Hackathon · Track C3, A Tutor for Every Learner</span>
      </Container>
    </footer>
  );
}
