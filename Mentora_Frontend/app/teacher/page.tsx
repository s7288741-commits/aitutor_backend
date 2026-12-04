import { TeacherInsights } from "@/components/analytics/teacher-insights";
import { Container } from "@/components/ui/container";

export default function TeacherPage() {
  return (
    <main className="flex-1 pt-32 pb-24 md:pt-40">
      <Container>
        <TeacherInsights />
      </Container>
    </main>
  );
}
