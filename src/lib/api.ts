import type {
  Difficulty,
  RawQuizQuestion,
  RawSyllabusTopic,
  TopicNotes,
} from "../types";

export class ClientApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ClientApiError(
      0,
      "NETWORK_ERROR",
      "Could not connect. Check your internet and try again."
    );
  }

  let data: Record<string, unknown> | null = null;
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const serverMessage =
      data && typeof data.error === "string"
        ? data.error
        : response.status === 429
          ? "The free limit is reached for now. Wait one minute and try again."
          : "Something went wrong. Please try again.";
    const code =
      data && typeof data.code === "string" ? data.code : "REQUEST_FAILED";
    throw new ClientApiError(response.status, code, serverMessage);
  }

  if (!data) {
    throw new ClientApiError(
      502,
      "EMPTY_RESPONSE",
      "Received an empty response. Please try again."
    );
  }

  return data as unknown as T;
}

export function requestSyllabusTopics(params: {
  subject: string;
  syllabus: string;
}): Promise<{ isSyllabus: boolean; topics: RawSyllabusTopic[] }> {
  return postJson("/api/syllabus", params);
}

export function requestTopicStudyPack(params: {
  subject: string;
  topicTitle: string;
  unit: string;
  difficulty: Difficulty;
}): Promise<{ notes: TopicNotes; quiz: RawQuizQuestion[] }> {
  return postJson("/api/topic", params);
}

export function requestRetakeQuiz(params: {
  subject: string;
  topicTitle: string;
  unit: string;
  missedConcepts: string[];
  previousQuestions: string[];
}): Promise<{ quiz: RawQuizQuestion[] }> {
  return postJson("/api/quiz/retake", params);
}
