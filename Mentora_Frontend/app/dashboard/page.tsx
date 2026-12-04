import { Dashboard } from "@/components/dashboard/dashboard";
import { StudentGate } from "@/components/learn/student-gate";
import { Container } from "@/components/ui/container";

export default function DashboardPage() {
  return (
    <main className="flex-1 pt-32 pb-24 md:pt-40">
      <Container>
        <StudentGate>
          <Dashboard />
        </StudentGate>
      </Container>
    </main>
  );
}
