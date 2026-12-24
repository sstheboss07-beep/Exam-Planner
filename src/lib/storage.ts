import type { StudyPlan } from "../types";

const STORAGE_KEY = "exam_planner_agent_state_v1";

let memoryFallback: string | null = null;

function canUseLocalStorage(): boolean {
  try {
    const testKey = "__exam_planner_storage_check__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function loadSavedPlan(): StudyPlan | null {
  try {
    const raw = canUseLocalStorage()
      ? window.localStorage.getItem(STORAGE_KEY)
      : memoryFallback;
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const candidate = parsed as Partial<StudyPlan>;
    if (
      typeof candidate.id !== "string" ||
      typeof candidate.subject !== "string" ||
      typeof candidate.examDate !== "string" ||
      !Array.isArray(candidate.days) ||
      !Array.isArray(candidate.topics)
    ) {
      return null;
    }
    return {
      ...candidate,
      revisions: Array.isArray(candidate.revisions) ? candidate.revisions : [],
      topicStudy:
        candidate.topicStudy && typeof candidate.topicStudy === "object"
          ? candidate.topicStudy
          : {},
      pendingSuggestion: candidate.pendingSuggestion ?? null,
      agentActivity: Array.isArray(candidate.agentActivity)
        ? candidate.agentActivity
        : [],
    } as StudyPlan;
  } catch {
    return null;
  }
}

export function savePlan(plan: StudyPlan): void {
  const serialized = JSON.stringify(plan);
  memoryFallback = serialized;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // localStorage blocked or quota exceeded; stay running in memory
  }
}

export function clearSavedPlan(): void {
  memoryFallback = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore when localStorage is blocked
  }
}
