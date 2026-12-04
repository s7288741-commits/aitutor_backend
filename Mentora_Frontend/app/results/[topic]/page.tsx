import { Suspense } from "react";
import { StudentGate } from "@/components/learn/student-gate";
import { ResultsView } from "@/components/progress/results-view";
import { LoadingState } from "@/components/state/states";
import { Container } from "@/components/ui/container";

export default function TopicResultsPage({ params }: PageProps<"/results/[topic]">) {
  return (
    <main className="flex-1 pt-32 pb-24 md:pt-40">
      <Container>
        <Suspense fallback={<LoadingState label="Gathering your evidence" />}>
          <Content params={params} />
        </Suspense>
      </Container>
    </main>
  );
}

async function Content({ params }: Pick<PageProps<"/results/[topic]">, "params">) {
  const { topic } = await params;
  return (
    <StudentGate>
      <ResultsView slug={topic} />
    </StudentGate>
  );
}
