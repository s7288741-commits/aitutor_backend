import { Suspense } from "react";
import { notFound } from "next/navigation";
import { QuizRunner } from "@/components/quiz/quiz-runner";
import { StudentGate } from "@/components/learn/student-gate";
import { LoadingState } from "@/components/state/states";
import { Container } from "@/components/ui/container";

type Props = PageProps<"/assessment/[topic]/[stage]">;

export default function AssessmentPage({ params }: Props) {
  return (
    <main className="flex-1 pt-32 pb-24 md:pt-40">
      <Container size="reading">
        <Suspense fallback={<LoadingState label="Preparing your quiz" />}>
          <Content params={params} />
        </Suspense>
      </Container>
    </main>
  );
}

async function Content({ params }: Pick<Props, "params">) {
  const { topic, stage } = await params;
  if (stage !== "before" && stage !== "after") notFound();
  return (
    <StudentGate>
      <QuizRunner slug={topic} stage={stage} />
    </StudentGate>
  );
}
