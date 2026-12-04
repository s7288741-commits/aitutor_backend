"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/label";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="flex flex-1 items-center pt-32 pb-24">
      <Container size="reading">
        <Eyebrow className="text-clay">Something went wrong</Eyebrow>
        <h1 className="type-h1 mt-5">This screen could not be shown.</h1>
        <p className="type-body mt-5 text-ash">
          Your progress is saved under your student ID. Try again, or return to the dashboard.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={reset}>Try again</Button>
          <Link href="/dashboard" className={buttonVariants({ variant: "secondary" })}>
            Go to dashboard
          </Link>
        </div>
      </Container>
    </main>
  );
}
