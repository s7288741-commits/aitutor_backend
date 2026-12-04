// DEMO MODE ONLY. Stands in for the FastAPI backend when it is not running.
// QUIZZES mirrors backend/quizzes.json so demo and live mode show the same subjects.
// Everything here is synthetic. The UI shows a "Demo data" marker while this is active.

import type { ExplainBody, HintBody, HintLevelBody, Language, Stage, SubmitBody } from "@/types/api";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Q = { question: string; options: string[]; correct_answer: string; concept: string };

const QUIZZES: Record<string, Record<Stage, Q[]>> = {
  "Basic Python": {
    before: [
      { question: "Given nums = [10, 20, 30, 40], what is nums[1]?", options: ["10", "20", "30", "Error"], correct_answer: "20", concept: "List Indexing" },
      { question: "What does len('Python') return?", options: ["5", "6", "7", "Python"], correct_answer: "6", concept: "String Length" },
      { question: "What is the output of 7 // 2 in Python?", options: ["3.5", "3", "4", "1"], correct_answer: "3", concept: "Floor Division" },
    ],
    after: [
      { question: "Given fruits = ['apple', 'banana', 'cherry'], what is fruits[2]?", options: ["apple", "banana", "cherry", "Error"], correct_answer: "cherry", concept: "List Indexing" },
      { question: "What does len('Code!') return?", options: ["4", "5", "6", "Code!"], correct_answer: "5", concept: "String Length" },
      { question: "What is the output of 9 // 4 in Python?", options: ["2.25", "2", "3", "1"], correct_answer: "2", concept: "Floor Division" },
    ],
  },
  "Data Structures": {
    before: [
      { question: "You push 1, 2 and 3 (in that order) onto an empty stack, then pop once. Which element is removed?", options: ["1", "2", "3", "None"], correct_answer: "3", concept: "Stack (LIFO)" },
      { question: "You enqueue A, B and C (in that order) into an empty queue, then dequeue once. Which element is removed?", options: ["A", "B", "C", "None"], correct_answer: "A", concept: "Queue (FIFO)" },
      { question: "What is the worst-case time complexity of binary search on a sorted array of n elements?", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], correct_answer: "O(log n)", concept: "Binary search" },
    ],
    after: [
      { question: "You push 10, 20, 30 and 40 (in that order) onto an empty stack, then pop twice. Which element is now on top?", options: ["10", "20", "30", "40"], correct_answer: "20", concept: "Stack (LIFO)" },
      { question: "You enqueue 5, 10, 15 and 20 (in that order) into an empty queue, then dequeue twice. Which element is now at the front?", options: ["5", "10", "15", "20"], correct_answer: "15", concept: "Queue (FIFO)" },
      { question: "Which condition must an array meet before you can use binary search on it?", options: ["It must be sorted", "It must have an even number of elements", "It must not contain zeros", "It must be stored as a linked list"], correct_answer: "It must be sorted", concept: "Binary search" },
    ],
  },
  "C Programming": {
    before: [
      { question: "What is the output of this C code?\n\nint a[5] = {10, 20, 30, 40, 50};\nprintf(\"%d\", a[2]);", options: ["20", "30", "40", "Error"], correct_answer: "30", concept: "Array indexing" },
      { question: "What is the output of this C code?\n\nint x = 5;\nint *p = &x;\n*p = 8;\nprintf(\"%d\", x);", options: ["5", "8", "The address of x", "Error"], correct_answer: "8", concept: "Pointers" },
      { question: "What is the output of this C code?\n\nvoid change(int n) { n = 100; }\n\nint main(void) {\n    int a = 7;\n    change(a);\n    printf(\"%d\", a);\n    return 0;\n}", options: ["7", "100", "0", "Error"], correct_answer: "7", concept: "Function parameters" },
    ],
    after: [
      { question: "What is the output of this C code?\n\nint a[] = {3, 6, 9, 12};\nprintf(\"%d\", a[1] + a[3]);", options: ["9", "15", "18", "21"], correct_answer: "18", concept: "Array indexing" },
      { question: "What is the output of this C code?\n\nint x = 10;\nint *p = &x;\n*p = *p + 5;\nprintf(\"%d\", x);", options: ["5", "10", "15", "Error"], correct_answer: "15", concept: "Pointers" },
      { question: "What is the output of this C code?\n\nvoid change(int *n) { *n = 50; }\n\nint main(void) {\n    int a = 4;\n    change(&a);\n    printf(\"%d\", a);\n    return 0;\n}", options: ["4", "50", "0", "Error"], correct_answer: "50", concept: "Function parameters" },
    ],
  },
};

const HINTS: Record<Language, [string, string, string]> = {
  English: [
    "Look closely at what the question is really asking. Which part of it is the key operation?",
    "Think about the underlying rule here. Apply it step by step instead of guessing from the options.",
    "Try a similar example first: work through a smaller version of the same problem, then come back to this one.",
  ],
  Hinglish: [
    "Question ko dhyaan se padho. Asli mein kya poocha ja raha hai?",
    "Iske peeche ka rule socho, aur step by step apply karo. Options se guess mat karo.",
    "Pehle ek similar, chhota example solve karo, phir original question pe wapas aao.",
  ],
  Hindi: [
    "प्रश्न को ध्यान से पढ़ें। असल में क्या पूछा जा रहा है?",
    "इसके पीछे का नियम सोचें और उसे चरण-दर-चरण लागू करें।",
    "पहले एक मिलता-जुलता छोटा उदाहरण हल करें, फिर मूल प्रश्न पर लौटें।",
  ],
  Marathi: [
    "प्रश्न नीट वाचा. नेमके काय विचारले आहे?",
    "यामागचा नियम आठवा आणि तो टप्प्याटप्प्याने वापरा.",
    "आधी असेच एक छोटे उदाहरण सोडवा, मग मूळ प्रश्नाकडे परत या.",
  ],
};

const FEEDBACK: Record<Language, Record<"understood" | "partial" | "not_yet", string>> = {
  English: {
    understood: "Excellent. You explained the reasoning clearly, not just the answer.",
    partial: "Good start. You have part of the idea. Add why each step works.",
    not_yet: "Not quite yet. Try describing the rule you used, in your own words.",
  },
  Hinglish: {
    understood: "Bahut badhiya! Aapne reasoning clearly samjhaya.",
    partial: "Achha start hai. Thoda aur batao ki har step kyun kaam karta hai.",
    not_yet: "Abhi nahi. Jo rule use kiya, use apne shabdon mein samjhao.",
  },
  Hindi: {
    understood: "बहुत बढ़िया! आपने तर्क को स्पष्ट रूप से समझाया।",
    partial: "अच्छी शुरुआत। बताइए कि हर चरण क्यों काम करता है।",
    not_yet: "अभी नहीं। जो नियम आपने उपयोग किया, उसे अपने शब्दों में समझाइए।",
  },
  Marathi: {
    understood: "खूप छान! तुम्ही कारण स्पष्टपणे समजावले.",
    partial: "चांगली सुरुवात. प्रत्येक पायरी का काम करते ते सांगा.",
    not_yet: "अजून नाही. तुम्ही वापरलेला नियम तुमच्या शब्दांत सांगा.",
  },
};

/* ---------- tiny local "database" for the demo ---------- */

type Db = {
  scores: Record<string, Record<string, { before?: number; after?: number }>>;
  hints: Record<string, Record<string, number>>;
  verdicts: Record<string, Record<string, string>>;
  /** Concepts the student needed hints for, per topic (most recent first). */
  weak: Record<string, Record<string, string[]>>;
};
const KEY = "mentora.mockdb";
const empty = (): Db => ({ scores: {}, hints: {}, verdicts: {}, weak: {} });
const load = (): Db => {
  try {
    const db = { ...empty(), ...JSON.parse(localStorage.getItem(KEY) ?? "") } as Db;
    // Older demo data stored a single string per topic.
    for (const s of Object.values(db.weak))
      for (const [t, v] of Object.entries(s)) if (!Array.isArray(v)) s[t] = v ? [String(v)] : [];
    return db;
  } catch {
    return empty();
  }
};
const save = (db: Db) => localStorage.setItem(KEY, JSON.stringify(db));
const bucket = <T>(m: Record<string, Record<string, T>>, id: string) => (m[id] ??= {});
const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

const seen = new Set<string>();

export const mockApi = {
  async topics() {
    await wait(400);
    return { topics: Object.keys(QUIZZES) };
  },

  async quiz(topic: string, stage: Stage) {
    await wait(600);
    const qs = QUIZZES[topic]?.[stage];
    if (!qs) throw new Error("Unknown topic");
    return { topic, stage, questions: qs.map((q, i) => ({ id: `${stage}-${i}`, ...q })) };
  },

  async submit(b: SubmitBody) {
    await wait(400);
    const db = load();
    if (b.stage === "before") {
      // A new diagnostic starts a fresh attempt for this topic.
      bucket(db.scores, b.student_id)[b.topic] = { before: b.score };
      delete db.hints[b.student_id]?.[b.topic];
      delete db.verdicts[b.student_id]?.[b.topic];
      delete db.weak[b.student_id]?.[b.topic];
    } else {
      bucket(db.scores, b.student_id)[b.topic] = { ...db.scores[b.student_id]?.[b.topic], after: b.score };
    }
    save(db);
    return { ok: true };
  },

  async hint(b: HintBody) {
    const key = `${b.topic}|${b.question}|${b.wrong_answer}|${b.language}`;
    const cached = seen.has(key);
    await wait(cached ? 250 : 1200);
    seen.add(key);
    const db = load();
    const h = bucket(db.hints, b.student_id);
    h[b.topic] = Math.max(h[b.topic] ?? 0, 1);
    const concept = Object.values(QUIZZES[b.topic] ?? {})
      .flat()
      .find((q) => q.question === b.question)?.concept;
    if (concept) {
      const w = bucket(db.weak, b.student_id);
      w[b.topic] = [concept, ...(w[b.topic] ?? []).filter((c) => c !== concept)];
    }
    save(db);
    return { hints: HINTS[b.language], guiding_question: null, cached, status: "ok" };
  },

  async hintLevel(b: HintLevelBody) {
    await wait(200);
    const db = load();
    const h = bucket(db.hints, b.student_id);
    h[b.topic] = Math.max(h[b.topic] ?? 0, b.level);
    save(db);
    return { ok: true };
  },

  async explain(b: ExplainBody) {
    await wait(1400);
    const text = b.student_explanation.trim();
    const words = text.split(/\s+/).filter(Boolean);
    const gibberish = words.length < 3 || !/[aeiouअ-ह]/i.test(text);
    const reasoning = /because|since|so |therefore|means|kyunki|क्योंकि|कारण/i.test(text);
    const verdict = gibberish ? "not_yet" : reasoning && words.length >= 10 ? "understood" : "partial";
    const db = load();
    bucket(db.verdicts, b.student_id)[b.topic] = verdict;
    save(db);
    return {
      verdict,
      feedback: FEEDBACK[b.language][verdict],
      status: gibberish ? "gibberish" : "ok",
    };
  },

  async progress(studentId: string) {
    await wait(500);
    const db = load();
    const topics = Object.entries(db.scores[studentId] ?? {}).map(([topic, s]) => ({
      topic,
      before_score: s.before ?? null,
      after_score: s.after ?? null,
      learning_gain: s.before != null && s.after != null ? s.after - s.before : null,
      weak_concept: db.weak[studentId]?.[topic]?.[0] ?? null,
      max_hint_level_used: db.hints[studentId]?.[topic] ?? 0,
      understanding: db.verdicts[studentId]?.[topic] ?? null,
    }));
    return { student_id: studentId, topics };
  },

  /** Aggregates the demo sessions actually saved in this browser. No invented numbers. */
  async insights(topic: string) {
    await wait(500);
    const db = load();
    const ids = Object.keys(db.scores).filter((id) => db.scores[id][topic]?.before != null);
    const before = ids.map((id) => db.scores[id][topic].before!);
    const done = ids.filter((id) => db.scores[id][topic].after != null);
    const after = done.map((id) => db.scores[id][topic].after!);
    const gains = done.map((id) => db.scores[id][topic].after! - db.scores[id][topic].before!);

    const hint = { "0": 0, "1": 0, "2": 0, "3": 0 } as Record<"0" | "1" | "2" | "3", number>;
    const und = { understood: 0, partial: 0, not_yet: 0 } as Record<string, number>;
    const concepts = new Map<string, number>();
    for (const id of ids) {
      const lvl = String(Math.min(3, db.hints[id]?.[topic] ?? 0)) as keyof typeof hint;
      hint[lvl] += 1;
      const v = db.verdicts[id]?.[topic];
      if (v && v in und) und[v] += 1;
      for (const c of db.weak[id]?.[topic] ?? []) concepts.set(c, (concepts.get(c) ?? 0) + 1);
    }

    return {
      topic,
      students: ids.length,
      avg_before_score: avg(before),
      avg_after_score: avg(after),
      avg_learning_gain: avg(gains),
      top_weak_concepts: [...concepts]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([mistake, count]) => ({ mistake, count })),
      hint_level_distribution: hint,
      understanding_distribution: und,
    };
  },
};

/** Synthetic class used only for the clearly labelled "sample preview" on the teacher page. */
export function sampleInsights(topic: string) {
  const uniq = [...new Set(Object.values(QUIZZES[topic] ?? {}).flat().map((q) => q.concept))];
  return {
    topic,
    students: 14,
    avg_before_score: 1.3,
    avg_after_score: 2.4,
    avg_learning_gain: 1.1,
    top_weak_concepts: uniq.map((c, i) => ({ mistake: c, count: [7, 5, 3][i] ?? 1 })),
    hint_level_distribution: { "0": 3, "1": 4, "2": 5, "3": 2 },
    understanding_distribution: { understood: 7, partial: 5, not_yet: 2 },
  };
}