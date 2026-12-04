"use client";

// Persistent prototype session: student identity, language, and per-topic run state.
// Stored in localStorage so the student ID survives refreshes (the plan requires a persistent student ID).

import { useSyncExternalStore } from "react";
import type { Language, Quiz, Stage, Verdict } from "@/types/api";

export type StageRun = {
  quiz: Quiz;
  answers: Record<string, string>;
  score: number;
  submittedAt: number;
};

export type TopicRun = {
  before?: StageRun;
  after?: StageRun;
  maxHintLevel?: number;
  verdict?: Verdict;
  tutorDone?: boolean;
};

/** Where a student should go next for a topic. */
export function nextStep(run: TopicRun | undefined, slug: string) {
  if (!run?.before) return { href: `/assessment/${slug}/before`, label: "Begin diagnostic", stage: "Not started" };
  if (!run.tutorDone) return { href: `/tutor/${slug}`, label: "Continue with the tutor", stage: "Tutoring" };
  if (!run.after) return { href: `/assessment/${slug}/after`, label: "Take the final quiz", stage: "Final quiz" };
  return { href: `/results/${slug}`, label: "View your results", stage: "Completed" };
}

export type SessionState = {
  ready: boolean;
  studentId: string | null;
  name: string | null;
  language: Language;
  runs: Record<string, TopicRun>;
};

const KEY = "mentora.session";
const SERVER: SessionState = { ready: false, studentId: null, name: null, language: "English", runs: {} };

let state: SessionState | null = null;
const listeners = new Set<() => void>();

function read(): SessionState {
  if (state) return state;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    state = { ...SERVER, ...saved, ready: true };
  } catch {
    state = { ...SERVER, ready: true };
  }
  return state!;
}

function write(next: SessionState) {
  state = next;
  const { ready: _ready, ...persisted } = next;
  void _ready;
  localStorage.setItem(KEY, JSON.stringify(persisted));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSession() {
  return useSyncExternalStore(subscribe, read, () => SERVER);
}

export const session = {
  get: read,

  signIn(name: string, existingId?: string) {
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 16) || "student";
    const id = existingId?.trim() || `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    write({ ...read(), studentId: id, name: name.trim() || id });
  },

  signOut() {
    write({ ...SERVER, ready: true });
  },

  setLanguage(language: Language) {
    write({ ...read(), language });
  },

  saveStage(topic: string, stage: Stage, run: StageRun) {
    const s = read();
    const prev = s.runs[topic] ?? {};
    // A new "before" attempt starts a fresh run for the topic.
    const nextRun: TopicRun = stage === "before" ? { before: run } : { ...prev, after: run };
    write({ ...s, runs: { ...s.runs, [topic]: nextRun } });
  },

  patchRun(topic: string, patch: Partial<TopicRun>) {
    const s = read();
    write({ ...s, runs: { ...s.runs, [topic]: { ...s.runs[topic], ...patch } } });
  },
};
