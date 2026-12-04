import { Suspense } from "react";
import { StudentGate } from "@/components/learn/student-gate";
import { LoadingState } from "@/components/state/states";
import { TutorSession } from "@/components/tutor/tutor-session";
import { Container } from "@/components/ui/container";

export default function TutorPage({ params }: PageProps<"/tutor/[topic]">) {
  return (
    <main className="flex-1 pt-32 pb-24 md:pt-40">
      <Container>
        <Suspense fallback={<LoadingState label="Opening the tutor" />}>
          <Content params={params} />
        </Suspense>
      </Container>
    </main>
  );
}

async function Content({ params }: Pick<PageProps<"/tutor/[topic]">, "params">) {
  const { topic } = await params;
  return (
    <StudentGate>
      <TutorSession slug={topic} />
    </StudentGate>
  );
}
