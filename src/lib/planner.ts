import { addDaysToKey, diffDaysLocal, getTodayLocalKey } from "./dates";
import type {
  DaySchedule,
  Difficulty,
  PlannedTopic,
  QuizQuestion,
  RawQuizQuestion,
  RawSyllabusTopic,
  StudyPlan,
  TopicStatus,
} from "../types";

export const SAMPLE_SUBJECT = "Database Management Systems";
export const SAMPLE_HOURS_PER_DAY = 2;
export const SAMPLE_SYLLABUS = [
  "Unit 1: Introduction to DBMS, three-level architecture, data independence, ER model",
  "Unit 2: Relational model, keys, relational algebra, SQL queries, joins",
  "Unit 3: Functional dependencies, normalization, 1NF, 2NF, 3NF, BCNF",
  "Unit 4: Transactions, ACID properties, concurrency control, deadlock",
  "Unit 5: Indexing, B+ trees, hashing, database recovery",
].join("\n");

const BASE_MINUTES: Record<Difficulty, number> = {
  Easy: 30,
  Medium: 45,
  Hard: 60,
};

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createId(prefix: string): string {
  return makeId(prefix);
}

export function buildStudyPlan(params: {
  subject: string;
  examDate: string;
  hoursPerDay: number;
  rawTopics: RawSyllabusTopic[];
  todayKey?: string;
}): StudyPlan {
  const todayKey = params.todayKey ?? getTodayLocalKey();
  const totalStudyDays = diffDaysLocal(todayKey, params.examDate);

  if (totalStudyDays < 1) {
    throw new Error("Exam date must be at least tomorrow.");
  }

  // All dates from today up to the day before the exam. Never place anything on exam day.
  const studyDateKeys: string[] = [];
  for (let i = 0; i < totalStudyDays; i++) {
    studyDateKeys.push(addDaysToKey(todayKey, i));
  }

  let revisionDayCount = 0;
  if (totalStudyDays >= 7) {
    revisionDayCount = 2;
  } else if (totalStudyDays >= 3) {
    revisionDayCount = 1;
  }

  const learningDayCount = studyDateKeys.length - revisionDayCount;
  const days: DaySchedule[] = studyDateKeys.map((date, idx) => ({
    date,
    kind: idx < learningDayCount ? "learning" : "revision",
    topicIds: [],
  }));

  const rawMinutes = params.rawTopics.map((t) => BASE_MINUTES[t.difficulty]);
  const rawTotalMinutes = rawMinutes.reduce((sum, m) => sum + m, 0);
  const availableMinutes = learningDayCount * params.hoursPerDay * 60;

  let isTimeShort = false;
  let scaledMinutes: number[];

  if (rawTotalMinutes > availableMinutes) {
    isTimeShort = true;
    const ratio = availableMinutes / rawTotalMinutes;
    scaledMinutes = rawMinutes.map((m) =>
      Math.max(10, Math.round((m * ratio) / 5) * 5)
    );
  } else {
    scaledMinutes = [...rawMinutes];
  }

  const totalMinutes = scaledMinutes.reduce((sum, m) => sum + m, 0);
  const topics: PlannedTopic[] = [];
  let earlierMinutes = 0;

  params.rawTopics.forEach((raw, idx) => {
    const minutes = scaledMinutes[idx];
    const computedDayIndex =
      totalMinutes > 0
        ? Math.floor((earlierMinutes / totalMinutes) * learningDayCount)
        : 0;
    const safeDayIndex = Math.max(
      0,
      Math.min(learningDayCount - 1, computedDayIndex)
    );

    const topicId = makeId("topic");
    topics.push({
      id: topicId,
      orderIndex: idx,
      title: raw.title,
      unit: raw.unit,
      difficulty: raw.difficulty,
      minutes,
      scheduledDate: days[safeDayIndex].date,
      status: "Not started",
    });

    days[safeDayIndex].topicIds.push(topicId);
    earlierMinutes += minutes;
  });

  return {
    id: makeId("plan"),
    subject: params.subject.trim(),
    examDate: params.examDate,
    hoursPerDay: params.hoursPerDay,
    createdDate: todayKey,
    isTimeShort,
    days,
    topics,
    revisions: [],
    topicStudy: {},
    pendingSuggestion: null,
    agentActivity: [],
  };
}

export function getTopicDoneCount(topics: PlannedTopic[]): number {
  return topics.filter((t) => t.status === "Okay" || t.status === "Strong").length;
}

export function getDayPlannedMinutes(plan: StudyPlan, dateKey: string): number {
  const day = plan.days.find((d) => d.date === dateKey);
  if (!day) return 0;
  const topicById = new Map(plan.topics.map((t) => [t.id, t]));
  const topicMinutes = day.topicIds.reduce(
    (sum, id) => sum + (topicById.get(id)?.minutes ?? 0),
    0
  );
  const revisionMinutes = plan.revisions
    .filter((r) => r.date === dateKey)
    .reduce((sum, r) => sum + r.minutes, 0);
  return topicMinutes + revisionMinutes;
}

export function pickRevisionDate(
  plan: StudyPlan,
  todayKey: string = getTodayLocalKey()
): string {
  const candidates: string[] = [];
  for (let offset = 1; offset <= 3; offset++) {
    const candidate = addDaysToKey(todayKey, offset);
    if (diffDaysLocal(candidate, plan.examDate) > 0) {
      candidates.push(candidate);
    }
  }

  if (candidates.length === 0) {
    return todayKey;
  }

  let bestDate = candidates[0];
  let bestMinutes = getDayPlannedMinutes(plan, bestDate);

  for (let i = 1; i < candidates.length; i++) {
    const date = candidates[i];
    const mins = getDayPlannedMinutes(plan, date);
    // Strict '<' preserves the earlier date on a tie.
    if (mins < bestMinutes) {
      bestDate = date;
      bestMinutes = mins;
    }
  }

  return bestDate;
}

export function getRevisionDayTopics(plan: StudyPlan): PlannedTopic[] {
  const weakAndNotStarted = plan.topics.filter(
    (t) => t.status === "Weak" || t.status === "Not started"
  );
  const okay = plan.topics.filter((t) => t.status === "Okay");
  return [...weakAndNotStarted, ...okay];
}

export function shuffleQuizOptions(rawQuestions: RawQuizQuestion[]): QuizQuestion[] {
  return rawQuestions.map((raw) => {
    const tagged = raw.options.map((text, idx) => ({
      text,
      isCorrect: idx === raw.correctIndex,
    }));

    // Fisher-Yates shuffle
    for (let i = tagged.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = tagged[i];
      tagged[i] = tagged[j];
      tagged[j] = temp;
    }

    const correctIndex = tagged.findIndex((item) => item.isCorrect);

    return {
      id: makeId("q"),
      question: raw.question,
      options: tagged.map((item) => item.text),
      correctIndex: correctIndex >= 0 ? correctIndex : 0,
      explanation: raw.explanation,
      concept: raw.concept,
    };
  });
}

export function statusFromScore(score: number): TopicStatus {
  if (score <= 2) return "Weak";
  if (score === 3) return "Okay";
  return "Strong";
}

export function scoreQuiz(
  questions: QuizQuestion[],
  selectedIndices: number[]
): {
  score: number;
  total: number;
  statusAfter: TopicStatus;
  missedConcepts: string[];
} {
  let score = 0;
  const missedConcepts: string[] = [];
  const seenConcepts = new Set<string>();

  questions.forEach((q, idx) => {
    const picked = selectedIndices[idx];
    if (picked === q.correctIndex) {
      score += 1;
    } else {
      const norm = q.concept.trim().toLowerCase();
      if (norm && !seenConcepts.has(norm)) {
        seenConcepts.add(norm);
        missedConcepts.push(q.concept.trim());
      }
    }
  });

  return {
    score,
    total: questions.length,
    statusAfter: statusFromScore(score),
    missedConcepts,
  };
}
