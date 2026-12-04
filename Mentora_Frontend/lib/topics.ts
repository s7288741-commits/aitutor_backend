"use client";

import { api } from "@/services/api";
import { useAsync } from "./use-async";

// Subject names contain "&" and ":", so routes use slugs and map back via /topics.
export const slugify = (topic: string) =>
  topic.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

let cache: Promise<string[]> | null = null;
export function loadTopics() {
  cache ??= api.getTopics().catch((e) => {
    cache = null;
    throw e;
  });
  return cache;
}

export function useTopics() {
  return useAsync(loadTopics, "topics");
}

/** Resolves a route slug to the backend's subject name. */
export function useTopic(slug: string | null) {
  const res = useAsync(async () => {
    const topics = await loadTopics();
    const name = topics.find((t) => slugify(t) === slug);
    if (!name) throw new Error("This subject is not available.");
    return name;
  }, slug);
  return { ...res, topic: res.data };
}

/** Short editorial descriptions for the subject menu. Unknown subjects fall back to none. */
export const TOPIC_NOTES: Record<string, string> = {
  "Basic Python": "Indexing, strings and operators: the building blocks of every program.",
  "Data Structures": "Stacks, queues and searching: how data is organised and found.",
  "C Programming": "Arrays, pointers and functions: how C works close to memory.",
};
