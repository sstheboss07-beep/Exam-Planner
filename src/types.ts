export type Difficulty = "Easy" | "Medium" | "Hard";

export type TopicStatus = "Not started" | "Weak" | "Okay" | "Strong";

export interface RawSyllabusTopic {
  title: string;
  unit: string;
  difficulty: Difficulty;
}

export interface KeyTerm {
  term: string;
  meaning: string;
}

export interface TopicNotes {
  summary: string;
  keyPoints: string[];
  keyTerms: KeyTerm[];
  examTip: string;
}

export interface RawQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  concept: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  concept: string;
}

export interface QuizAttempt {
  id: string;
  takenAt: string;
  score: number;
  total: number;
  statusAfter: TopicStatus;
  questions: QuizQuestion[];
  selectedIndices: number[];
  missedConcepts: string[];
  isRetake: boolean;
}

export interface TopicStudyData {
  notes: TopicNotes;
  initialQuiz: QuizQuestion[];
  latestAttempt: QuizAttempt | null;
  pendingRetakeQuiz: QuizQuestion[] | null;
  askedQuestions: string[];
}

export interface PlannedTopic {
  id: string;
  orderIndex: number;
  title: string;
  unit: string;
  difficulty: Difficulty;
  minutes: number;
  scheduledDate: string; // YYYY-MM-DD local
  status: TopicStatus;
}

export interface RevisionItem {
  id: string;
  topicId: string;
  topicTitle: string;
  date: string; // YYYY-MM-DD local
  minutes: number; // Always 30
  addedAt: string;
  done: boolean;
  missedConcepts: string[];
}

export interface DaySchedule {
  date: string; // YYYY-MM-DD local
  kind: "learning" | "revision";
  topicIds: string[];
}

export interface AgentSuggestion {
  id: string;
  topicId: string;
  topicTitle: string;
  score: number;
  total: number;
  missedConcepts: string[];
  suggestedDate: string; // YYYY-MM-DD local
  createdAt: string;
}

export type AgentActivityOutcome = "Accepted" | "Declined" | "On track" | "Already waiting";

export interface AgentActivityEntry {
  id: string;
  createdAt: string;
  topicId: string;
  topicTitle: string;
  noticed: string;
  suggested: string;
  choice: string;
  outcome: AgentActivityOutcome;
}

export interface StudyPlan {
  id: string;
  subject: string;
  examDate: string; // YYYY-MM-DD local
  hoursPerDay: number;
  createdDate: string; // YYYY-MM-DD local
  isTimeShort: boolean;
  days: DaySchedule[];
  topics: PlannedTopic[];
  revisions: RevisionItem[];
  topicStudy: Record<string, TopicStudyData>;
  pendingSuggestion: AgentSuggestion | null;
  agentActivity: AgentActivityEntry[];
}

export interface SetupDraft {
  subject: string;
  syllabus: string;
  examDate: string;
  hoursPerDay: number;
}
