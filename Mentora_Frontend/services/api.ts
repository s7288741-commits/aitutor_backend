// Single entry point for all backend calls.
// NEXT_PUBLIC_API_MODE=live  → calls the FastAPI backend
// anything else (default)    → local mock (services/mock.ts) until the backend is connected

import type {
  AiStatus,
  ExplainBody,
  ExplainResponse,
  HintBody,
  HintLevelBody,
  HintResponse,
  Insights,
  Progress,
  Quiz,
  QuizQuestion,
  Stage,
  SubmitBody,
  TopicProgress,
  Verdict,
} from "@/types/api";
import { mockApi, sampleInsights } from "./mock";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";
export const IS_MOCK = process.env.NEXT_PUBLIC_API_MODE !== "live";

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit, timeoutMs = 30000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
    if (!res.ok) {
      throw new ApiError(
        res.status === 422
          ? "The request was not accepted (422)."
          : `The server responded with ${res.status}.`,
        res.status
      );
    }
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if ((e as Error).name === "AbortError") throw new ApiError("The request timed out.");
    throw new ApiError("Could not reach the Mentora server.");
  } finally {
    clearTimeout(timer);
  }
}

/** /hint and /explain call Gemini; the backend may try up to 4 models (20 s each = 80 s max). */
const AI_TIMEOUT_MS = 90000;

const post = <T>(path: string, body: unknown, timeoutMs?: number) =>
  request<T>(path, { method: "POST", body: JSON.stringify(body) }, timeoutMs);

/* ---------- normalisers: tolerate small shape differences ---------- */

/* eslint-disable @typescript-eslint/no-explicit-any */
const num = (v: any): number | null =>
  v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? null : Number(v);

export const normText = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export function normVerdict(v: any): Verdict | null {
  if (!v) return null;
  const s = String(v).toLowerCase().replace(/[\s-]+/g, "_");
  if (s.startsWith("understood")) return "understood";
  if (s.startsWith("partial")) return "partial";
  if (s.startsWith("not")) return "not_yet";
  return null;
}

const normStatus = (v: any): AiStatus =>
  v === "gibberish" || v === "fallback" ? v : "ok";

export function normQuiz(raw: any, topic: string, stage: Stage): Quiz {
  const list: any[] = Array.isArray(raw) ? raw : raw?.questions ?? raw?.quiz ?? [];
  const questions: QuizQuestion[] = list.map((q, i) => {
    const rawOpts = q.options ?? q.choices ?? [];
    const options: string[] = Array.isArray(rawOpts)
      ? rawOpts.map(String)
      : Object.values(rawOpts).map(String);
    let correct = String(q.correct_answer ?? q.answer ?? "");
    if (!options.some((o) => normText(o) === normText(correct))) {
      if (!Array.isArray(rawOpts) && correct in rawOpts) correct = String(rawOpts[correct]);
      else if (/^[A-Da-d]$/.test(correct.trim()))
        correct = options[correct.trim().toUpperCase().charCodeAt(0) - 65] ?? correct;
      else if (/^\d+$/.test(correct) && options[Number(correct)]) correct = options[Number(correct)];
    }
    return {
      id: String(q.id ?? i),
      question: String(q.question ?? q.text ?? ""),
      options,
      correct_answer: correct,
      concept: q.concept ?? q.skill ?? undefined,
    };
  });
  return { topic, stage, questions };
}

export const isCorrect = (q: QuizQuestion, choice: string | undefined) =>
  !!choice && normText(choice) === normText(q.correct_answer);

function normHint(raw: any): HintResponse {
  const list: string[] = Array.isArray(raw?.hints)
    ? raw.hints.map(String)
    : [raw?.hint, raw?.explanation, raw?.example].filter(Boolean).map(String);
  const fallback = "Take another look at the question. What is it really asking?";
  const hints = [0, 1, 2].map((i) => list[i] ?? list[list.length - 1] ?? fallback) as [
    string,
    string,
    string,
  ];
  return {
    hints,
    guiding_question: raw?.guiding_question ?? undefined,
    cached: Boolean(raw?.cached),
    status: normStatus(raw?.status),
  };
}

function normExplain(raw: any): ExplainResponse {
  return {
    verdict: normVerdict(raw?.verdict) ?? "not_yet",
    feedback: String(raw?.feedback ?? ""),
    status: normStatus(raw?.status),
  };
}

export function normProgress(raw: any, studentId: string): Progress {
  const src = raw?.topics ?? raw?.progress ?? raw?.subjects ?? raw;
  let entries: any[] = [];
  if (Array.isArray(src)) entries = src;
  else if (src && typeof src === "object")
    entries = Object.entries(src)
      .filter(([, v]) => v && typeof v === "object" && !Array.isArray(v))
      .map(([k, v]: [string, any]) => ({ topic: k, ...v }));

  const topics: TopicProgress[] = entries
    .filter((e) => e.topic ?? e.subject)
    .map((e) => {
      const before = num(e.before_score ?? e.before);
      const after = num(e.after_score ?? e.after);
      return {
        topic: String(e.topic ?? e.subject),
        before_score: before,
        after_score: after,
        learning_gain:
          num(e.learning_gain ?? e.gain) ??
          (before !== null && after !== null ? after - before : null),
        weak_concept: e.weak_concept ?? e.weak_concepts?.[0] ?? null,
        max_hint_level_used: num(e.max_hint_level_used),
        understanding: normVerdict(e.understanding),
      };
    });
  return { student_id: studentId, topics };
}

function normInsights(raw: any, topic: string): Insights {
  const hd = raw?.hint_level_distribution ?? {};
  const ud = raw?.understanding_distribution ?? {};
  const ud2: Record<Verdict, number> = { understood: 0, partial: 0, not_yet: 0 };
  for (const [k, v] of Object.entries(ud)) {
    const key = normVerdict(k);
    if (key) ud2[key] += Number(v) || 0;
  }
  return {
    topic: raw?.topic ?? topic,
    students: Number(raw?.students ?? raw?.student_count ?? 0) || 0,
    avg_before_score: num(raw?.avg_before_score),
    avg_after_score: num(raw?.avg_after_score),
    avg_learning_gain: num(raw?.avg_learning_gain),
    top_weak_concepts: (raw?.top_weak_concepts ?? []).map((c: any) =>
      typeof c === "string"
        ? { mistake: c, count: 1 }
        : { mistake: String(c.mistake ?? c.concept ?? ""), count: Number(c.count) || 0 }
    ),
    hint_level_distribution: {
      "0": Number(hd["0"] ?? hd[0]) || 0,
      "1": Number(hd["1"] ?? hd[1]) || 0,
      "2": Number(hd["2"] ?? hd[2]) || 0,
      "3": Number(hd["3"] ?? hd[3]) || 0,
    },
    understanding_distribution: ud2,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/* ---------- public API ---------- */

const enc = encodeURIComponent;

export const api = {
  async getTopics(): Promise<string[]> {
    const raw = IS_MOCK ? await mockApi.topics() : await request<{ topics: string[] }>("/topics");
    return (raw?.topics ?? []).map(String);
  },

  async getQuiz(topic: string, stage: Stage): Promise<Quiz> {
    const raw = IS_MOCK
      ? await mockApi.quiz(topic, stage)
      : await request<unknown>(`/quiz/${enc(topic)}/${stage}`);
    return normQuiz(raw, topic, stage);
  },

  async submit(body: SubmitBody): Promise<void> {
    if (IS_MOCK) await mockApi.submit(body);
    else await post("/submit", body);
  },

  async getHints(body: HintBody): Promise<HintResponse> {
    return normHint(IS_MOCK ? await mockApi.hint(body) : await post("/hint", body, AI_TIMEOUT_MS));
  },

  async trackHintLevel(body: HintLevelBody): Promise<void> {
    if (IS_MOCK) await mockApi.hintLevel(body);
    else await post("/hint/level", body);
  },

  async explain(body: ExplainBody): Promise<ExplainResponse> {
    return normExplain(IS_MOCK ? await mockApi.explain(body) : await post("/explain", body, AI_TIMEOUT_MS));
  },

  async getProgress(studentId: string): Promise<Progress> {
    const raw = IS_MOCK
      ? await mockApi.progress(studentId)
      : await request<unknown>(`/progress/${enc(studentId)}`);
    return normProgress(raw, studentId);
  },

  /** Synthetic sample class, for the labelled preview on the teacher page only. */
  getSampleInsights(topic: string): Insights {
    return normInsights(sampleInsights(topic), topic);
  },

  async getInsights(topic: string): Promise<Insights> {
    const raw = IS_MOCK
      ? await mockApi.insights(topic)
      : await request<unknown>(`/insights/${enc(topic)}`);
    return normInsights(raw, topic);
  },
};
