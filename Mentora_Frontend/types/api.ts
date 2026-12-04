// Shapes from the backend handover (AI Tutor Backend Handover, 2 Dec 2026).
// Normalisers in services/api.ts adapt raw responses to these types.

export type Language = "English" | "Hinglish" | "Hindi" | "Marathi";
export const LANGUAGES: Language[] = ["English", "Hinglish", "Hindi", "Marathi"];

export type Stage = "before" | "after";
export type Verdict = "understood" | "partial" | "not_yet";
export type AiStatus = "ok" | "gibberish" | "fallback";

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  /** Kept client-side for checking only. Never render. */
  correct_answer: string;
  concept?: string;
};

export type Quiz = {
  topic: string;
  stage: Stage;
  questions: QuizQuestion[];
};

export type SubmitBody = {
  student_id: string;
  topic: string;
  stage: Stage;
  score: number;
};

export type HintBody = {
  student_id: string;
  topic: string;
  question: string;
  wrong_answer: string;
  correct_answer: string;
  language: Language;
};

export type HintResponse = {
  hints: [string, string, string];
  guiding_question?: string;
  cached: boolean;
  status: AiStatus;
};

export type HintLevelBody = {
  student_id: string;
  topic: string;
  level: 2 | 3;
};

export type ExplainBody = {
  student_id: string;
  topic: string;
  question: string;
  correct_answer: string;
  student_explanation: string;
  language: Language;
};

export type ExplainResponse = {
  verdict: Verdict;
  feedback: string;
  status: AiStatus;
};

export type TopicProgress = {
  topic: string;
  before_score: number | null;
  after_score: number | null;
  learning_gain: number | null;
  weak_concept: string | null;
  max_hint_level_used: number | null;
  understanding: Verdict | null;
};

export type Progress = {
  student_id: string;
  topics: TopicProgress[];
};

export type Insights = {
  topic: string;
  students: number;
  avg_before_score: number | null;
  avg_after_score: number | null;
  avg_learning_gain: number | null;
  top_weak_concepts: { mistake: string; count: number }[];
  hint_level_distribution: Record<"0" | "1" | "2" | "3", number>;
  understanding_distribution: Record<Verdict, number>;
};
