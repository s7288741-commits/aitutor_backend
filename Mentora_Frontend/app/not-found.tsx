import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/label";

export default function NotFound() {
  return (
    <main id="main" className="flex flex-1 items-center pt-32 pb-24">
      <Container className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Eyebrow accent>404</Eyebrow>
          <h1 className="type-display mt-6">
            This page
            <br />
            <em className="text-ash">does not exist.</em>
          </h1>
        </div>
        <div className="flex flex-col justify-end gap-6 lg:col-span-4">
          <p className="type-body text-ash">The link may be outdated, or the subject may have moved.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard" className={buttonVariants()}>
              Go to dashboard <ArrowRight />
            </Link>
            <Link href="/" className={buttonVariants({ variant: "secondary" })}>
              Home
            </Link>
          </div>
        </div>
      </Container>
    </main>
  );
}
