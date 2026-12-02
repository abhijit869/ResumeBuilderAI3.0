import { GoogleGenAI } from '@google/genai';

export const AI_TIMEOUT_MS = 15_000;

const WINDOW_MS = 60_000;
const PER_USER = 12;
const TOTAL = 60;
const MAX_IN_FLIGHT = 5;

type GenerationBudget = {
  resetAt: number;
  total: number;
  inFlight: number;
  requests: Map<string, number>;
};

const server = globalThis as typeof globalThis & { resumeBuilderAiBudget?: GenerationBudget };
const budget = server.resumeBuilderAiBudget ??= { resetAt: 0, total: 0, inFlight: 0, requests: new Map() };

// Per-process protection for the hosted service. Multiple replicas each have
// their own budget, so provider quotas still matter.
export function reserveGeneration(uid: string, now = Date.now()) {
  if (now >= budget.resetAt) {
    budget.resetAt = now + WINDOW_MS;
    budget.total = 0;
    budget.requests.clear();
  }
  const count = budget.requests.get(uid) ?? 0;
  if (count >= PER_USER || budget.total >= TOTAL || budget.inFlight >= MAX_IN_FLIGHT) return null;
  budget.requests.set(uid, count + 1);
  budget.total += 1;
  budget.inFlight += 1;
  return () => { budget.inFlight -= 1; };
}

export function getAiClient() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({ apiKey: key, httpOptions: { timeout: AI_TIMEOUT_MS } });
}

export function getAiModel() {
  return process.env.GEMINI_MODEL?.trim() || 'gemini-3-flash-preview';
}
