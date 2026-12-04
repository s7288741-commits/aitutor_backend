"use client";

import { useState } from "react";
import { Reveal, RevealLines } from "@/components/motion/reveal";
import { LoadingState } from "@/components/state/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eyebrow, FieldHint, Label } from "@/components/ui/label";
import { session, useSession } from "@/lib/session";

/** Renders children only once a prototype student identity exists. */
export function StudentGate({ children }: { children: React.ReactNode }) {
  const { ready, studentId } = useSession();
  const [name, setName] = useState("");
  const [existing, setExisting] = useState("");
  const [useExisting, setUseExisting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!ready) return <LoadingState label="Preparing your session" />;
  if (studentId) return <>{children}</>;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (useExisting ? !existing.trim() : !name.trim()) {
      setError(useExisting ? "Enter your student ID." : "Enter a name or pseudonym.");
      return;
    }
    session.signIn(useExisting ? existing : name, useExisting ? existing : undefined);
  };

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <Eyebrow accent>Before we begin</Eyebrow>
        <RevealLines as="h1" className="type-h1 mt-5" lines={["Who is", "learning today?"]} />
        <Reveal delay={0.3}>
          <p className="type-body mt-6 max-w-md text-ash">
            Mentora keeps your progress under a student ID so it can measure how your
            understanding changes. Use a pseudonym. This prototype needs no personal details.
          </p>
        </Reveal>
      </div>

      <Reveal delay={0.2} className="lg:col-span-5 lg:col-start-8">
        <form onSubmit={submit} className="surface-raised space-y-6 p-6 md:p-8" noValidate>
          {useExisting ? (
            <div className="space-y-2">
              <Label htmlFor="sid">Student ID</Label>
              <Input
                id="sid"
                value={existing}
                onChange={(e) => (setExisting(e.target.value), setError(null))}
                placeholder="e.g. s1"
                aria-invalid={!!error}
                autoFocus
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="name">Your name or a pseudonym</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => (setName(e.target.value), setError(null))}
                placeholder="e.g. Aarav"
                aria-invalid={!!error}
                autoFocus
                maxLength={40}
              />
            </div>
          )}
          {error && (
            <FieldHint tone="error" role="alert">
              {error}
            </FieldHint>
          )}
          <Button type="submit" size="lg" className="w-full">
            Continue
          </Button>
          <Button
            type="button"
            variant="link"
            className="text-sm text-ash"
            onClick={() => (setUseExisting((u) => !u), setError(null))}
          >
            {useExisting ? "Create a new student ID instead" : "I already have a student ID"}
          </Button>
        </form>
      </Reveal>
    </div>
  );
}
