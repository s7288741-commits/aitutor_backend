import { Suspense } from "react";
import { StudentGate } from "@/components/learn/student-gate";
import { SubjectIntro } from "@/components/learn/subject-intro";
import { LoadingState } from "@/components/state/states";
import { Container } from "@/components/ui/container";

export default function LearnPage({ params }: PageProps<"/learn/[topic]">) {
  return (
    <main className="flex-1 pt-32 pb-24 md:pt-40">
      <Container>
        <Suspense fallback={<LoadingState label="Loading subject" />}>
          <Content params={params} />
        </Suspense>
      </Container>
    </main>
  );
}

async function Content({ params }: Pick<PageProps<"/learn/[topic]">, "params">) {
  const { topic } = await params;
  return (
    <StudentGate>
      <SubjectIntro slug={topic} />
    </StudentGate>
  );
}
