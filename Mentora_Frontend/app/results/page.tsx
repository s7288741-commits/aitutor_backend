import { StudentGate } from "@/components/learn/student-gate";
import { ResultsView } from "@/components/progress/results-view";
import { Container } from "@/components/ui/container";

export default function ResultsPage() {
  return (
    <main className="flex-1 pt-32 pb-24 md:pt-40">
      <Container>
        <StudentGate>
          <ResultsView />
        </StudentGate>
      </Container>
    </main>
  );
}
