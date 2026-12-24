import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Footer } from "./components/Footer";
import { PlanScreen } from "./components/PlanScreen";
import { SetupScreen } from "./components/SetupScreen";
import { TopicScreen, type TopicViewMode } from "./components/TopicScreen";
import {
  ClientApiError,
  requestRetakeQuiz,
  requestSyllabusTopics,
  requestTopicStudyPack,
} from "./lib/api";
import {
  formatLocalTimeLabel,
  formatShortDate,
  getTodayLocalKey,
} from "./lib/dates";
import {
  buildStudyPlan,
  createId,
  pickRevisionDate,
  scoreQuiz,
  shuffleQuizOptions,
} from "./lib/planner";
import { clearSavedPlan, loadSavedPlan, savePlan } from "./lib/storage";
import type {
  AgentActivityEntry,
  AgentSuggestion,
  QuizAttempt,
  QuizQuestion,
  RevisionItem,
  SetupDraft,
  StudyPlan,
  TopicStudyData,
} from "./types";

const EMPTY_DRAFT: SetupDraft = {
  subject: "",
  syllabus: "",
  examDate: "",
  hoursPerDay: 2,
};

function ExamPlannerApp() {
  const [plan, setPlan] = useState<StudyPlan | null>(() => loadSavedPlan());
  const [draft, setDraft] = useState<SetupDraft>(EMPTY_DRAFT);

  // Setup state
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupCanRetry, setSetupCanRetry] = useState(false);
  const lastSubmittedDraftRef = useRef<SetupDraft | null>(null);

  // Topic screen navigation state
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [topicMode, setTopicMode] = useState<TopicViewMode>("notes");
  const [activeQuizQuestions, setActiveQuizQuestions] = useState<
    QuizQuestion[] | null
  >(null);
  const [activeQuizIsRetake, setActiveQuizIsRetake] = useState(false);
  const [activeRevisionId, setActiveRevisionId] = useState<string | null>(null);
  const [justCompletedRevision, setJustCompletedRevision] = useState(false);

  const [topicLoadingNotes, setTopicLoadingNotes] = useState(false);
  const [topicLoadingRetake, setTopicLoadingRetake] = useState(false);
  const [topicError, setTopicError] = useState<string | null>(null);

  const inFlightTopicRef = useRef<string | null>(null);
  const inFlightRetakeRef = useRef(false);

  useEffect(() => {
    if (plan) {
      savePlan(plan);
    }
  }, [plan]);

  const updatePlan = useCallback((updater: (prev: StudyPlan) => StudyPlan) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      savePlan(next);
      return next;
    });
  }, []);

  const handleCreatePlan = useCallback(async (submitted: SetupDraft) => {
    if (setupLoading) return;
    lastSubmittedDraftRef.current = submitted;
    setSetupLoading(true);
    setSetupError(null);
    setSetupCanRetry(false);

    try {
      const response = await requestSyllabusTopics({
        subject: submitted.subject,
        syllabus: submitted.syllabus,
      });

      if (!response.isSyllabus) {
        setSetupError(
          "This does not look like a syllabus. Please paste the topics or units of one subject."
        );
        setSetupCanRetry(false);
        return;
      }

      const newPlan = buildStudyPlan({
        subject: submitted.subject,
        examDate: submitted.examDate,
        hoursPerDay: submitted.hoursPerDay,
        rawTopics: response.topics,
        todayKey: getTodayLocalKey(),
      });

      savePlan(newPlan);
      setPlan(newPlan);
      setActiveTopicId(null);
      setSetupError(null);
      setSetupCanRetry(false);
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (err) {
      const msg =
        err instanceof ClientApiError
          ? err.message
          : "Something went wrong. Please try again.";
      setSetupError(msg);
      setSetupCanRetry(true);
    } finally {
      setSetupLoading(false);
    }
  }, [setupLoading]);

  const handleRetrySetup = useCallback(() => {
    const toRetry = lastSubmittedDraftRef.current ?? draft;
    void handleCreatePlan(toRetry);
  }, [draft, handleCreatePlan]);

  const loadTopicStudy = useCallback(
    async (currentPlan: StudyPlan, topicId: string) => {
      if (currentPlan.topicStudy[topicId]) {
        return;
      }
      if (inFlightTopicRef.current === topicId) {
        return;
      }
      const topic = currentPlan.topics.find((t) => t.id === topicId);
      if (!topic) return;

      inFlightTopicRef.current = topicId;
      setTopicLoadingNotes(true);
      setTopicError(null);

      try {
        const result = await requestTopicStudyPack({
          subject: currentPlan.subject,
          topicTitle: topic.title,
          unit: topic.unit,
          difficulty: topic.difficulty,
        });

        const shuffledQuiz = shuffleQuizOptions(result.quiz);
        const studyData: TopicStudyData = {
          notes: result.notes,
          initialQuiz: shuffledQuiz,
          latestAttempt: null,
          pendingRetakeQuiz: null,
          askedQuestions: shuffledQuiz.map((q) => q.question),
        };

        updatePlan((prev) => ({
          ...prev,
          topicStudy: {
            ...prev.topicStudy,
            [topicId]: studyData,
          },
        }));
        setActiveQuizQuestions(shuffledQuiz);
        setActiveQuizIsRetake(false);
      } catch (err) {
        const msg =
          err instanceof ClientApiError
            ? err.message
            : "Could not load notes and quiz. Please try again.";
        setTopicError(msg);
      } finally {
        inFlightTopicRef.current = null;
        setTopicLoadingNotes(false);
      }
    },
    [updatePlan]
  );

  const handleStudyTopic = useCallback(
    (topicId: string) => {
      if (!plan) return;
      setActiveTopicId(topicId);
      setTopicMode("notes");
      setActiveRevisionId(null);
      setJustCompletedRevision(false);
      setTopicError(null);

      const existing = plan.topicStudy[topicId];
      if (existing) {
        setActiveQuizQuestions(existing.initialQuiz);
        setActiveQuizIsRetake(false);
      } else {
        setActiveQuizQuestions(null);
        setActiveQuizIsRetake(false);
        void loadTopicStudy(plan, topicId);
      }
      window.scrollTo({ top: 0, behavior: "auto" });
    },
    [plan, loadTopicStudy]
  );

  const startRetakeForTopic = useCallback(
    async (topicId: string, revisionId: string | null) => {
      if (!plan || inFlightRetakeRef.current) return;
      const topic = plan.topics.find((t) => t.id === topicId);
      if (!topic) return;

      setActiveTopicId(topicId);
      setActiveRevisionId(revisionId);
      setJustCompletedRevision(false);
      setTopicError(null);

      const existingStudy = plan.topicStudy[topicId];
      // If notes aren't cached yet, fetch full study pack first.
      if (!existingStudy) {
        setTopicMode("notes");
        setActiveQuizQuestions(null);
        setActiveQuizIsRetake(false);
        window.scrollTo({ top: 0, behavior: "auto" });
        await loadTopicStudy(plan, topicId);
        return;
      }

      inFlightRetakeRef.current = true;
      setTopicLoadingRetake(true);
      setTopicMode("quiz");
      window.scrollTo({ top: 0, behavior: "auto" });

      try {
        const missedConcepts =
          existingStudy.latestAttempt?.missedConcepts ?? [];
        const previousQuestions = existingStudy.askedQuestions ?? [];

        const result = await requestRetakeQuiz({
          subject: plan.subject,
          topicTitle: topic.title,
          unit: topic.unit,
          missedConcepts,
          previousQuestions,
        });

        const shuffledRetake = shuffleQuizOptions(result.quiz);

        updatePlan((prev) => {
          const study = prev.topicStudy[topicId];
          if (!study) return prev;
          return {
            ...prev,
            topicStudy: {
              ...prev.topicStudy,
              [topicId]: {
                ...study,
                pendingRetakeQuiz: shuffledRetake,
                askedQuestions: [
                  ...study.askedQuestions,
                  ...shuffledRetake.map((q) => q.question),
                ].slice(-20),
              },
            },
          };
        });

        setActiveQuizQuestions(shuffledRetake);
        setActiveQuizIsRetake(true);
      } catch (err) {
        const msg =
          err instanceof ClientApiError
            ? err.message
            : "Could not write new quiz questions. Please try again.";
        setTopicError(msg);
      } finally {
        inFlightRetakeRef.current = false;
        setTopicLoadingRetake(false);
      }
    },
    [plan, loadTopicStudy, updatePlan]
  );

  const handleRetakeFromRevision = useCallback(
    (revision: RevisionItem) => {
      void startRetakeForTopic(revision.topicId, revision.id);
    },
    [startRetakeForTopic]
  );

  const handleStartQuizFromNotes = useCallback(() => {
    if (!plan || !activeTopicId) return;
    const existing = plan.topicStudy[activeTopicId];
    if (!existing) return;
    setActiveQuizQuestions(existing.initialQuiz);
    setActiveQuizIsRetake(false);
    setJustCompletedRevision(false);
    setTopicError(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [plan, activeTopicId]);

  const handleSubmitQuiz = useCallback(
    (
      questions: QuizQuestion[],
      selectedIndices: number[],
      isRetake: boolean
    ) => {
      if (!activeTopicId) return;
      const scored = scoreQuiz(questions, selectedIndices);
      const nowLabel = formatLocalTimeLabel(new Date());

      let completedWaitingRevision = false;

      updatePlan((prev) => {
        const topic = prev.topics.find((t) => t.id === activeTopicId);
        const study = prev.topicStudy[activeTopicId];
        if (!topic || !study) return prev;

        const attempt: QuizAttempt = {
          id: createId("attempt"),
          takenAt: nowLabel,
          score: scored.score,
          total: scored.total,
          statusAfter: scored.statusAfter,
          questions,
          selectedIndices,
          missedConcepts: scored.missedConcepts,
          isRetake,
        };

        const updatedTopics = prev.topics.map((t) =>
          t.id === activeTopicId ? { ...t, status: scored.statusAfter } : t
        );

        let updatedRevisions = prev.revisions;
        let nextSuggestion =
          prev.pendingSuggestion &&
          prev.pendingSuggestion.topicId === activeTopicId
            ? null
            : prev.pendingSuggestion;
        let nextActivity = prev.agentActivity;

        if (scored.score >= 3) {
          const hasWaiting = prev.revisions.some(
            (r) => r.topicId === activeTopicId && !r.done
          );
          if (hasWaiting) {
            completedWaitingRevision = true;
            updatedRevisions = prev.revisions.map((r) =>
              r.topicId === activeTopicId && !r.done ? { ...r, done: true } : r
            );
          }

          const entry: AgentActivityEntry = {
            id: createId("act"),
            createdAt: nowLabel,
            topicId: topic.id,
            topicTitle: topic.title,
            noticed: `You scored ${scored.score} out of ${scored.total} in ${topic.title}.`,
            suggested: "No plan change needed.",
            choice: hasWaiting
              ? "Waiting revision marked done"
              : "Kept current plan",
            outcome: "On track",
          };
          nextActivity = [entry, ...nextActivity];
        } else {
          // If this retake came directly from a waiting revision item, mark that attempted revision as done.
          if (activeRevisionId) {
            updatedRevisions = prev.revisions.map((r) =>
              r.id === activeRevisionId ? { ...r, done: true } : r
            );
          }

          const existingWaiting = updatedRevisions.find(
            (r) => r.topicId === activeTopicId && !r.done
          );
          const missedText =
            scored.missedConcepts.length > 0
              ? scored.missedConcepts.join(", ")
              : topic.title;

          if (existingWaiting) {
            const entry: AgentActivityEntry = {
              id: createId("act"),
              createdAt: nowLabel,
              topicId: topic.id,
              topicTitle: topic.title,
              noticed: `You scored ${scored.score} out of ${scored.total} in ${topic.title}. You missed: ${missedText}.`,
              suggested: `A 30-minute revision is already waiting on ${formatShortDate(existingWaiting.date)}.`,
              choice: "No new revision added",
              outcome: "Already waiting",
            };
            nextActivity = [entry, ...nextActivity];
          } else {
            const tempPlan: StudyPlan = {
              ...prev,
              topics: updatedTopics,
              revisions: updatedRevisions,
            };
            const suggestedDate = pickRevisionDate(
              tempPlan,
              getTodayLocalKey()
            );
            const suggestion: AgentSuggestion = {
              id: createId("sug"),
              topicId: topic.id,
              topicTitle: topic.title,
              score: scored.score,
              total: scored.total,
              missedConcepts: scored.missedConcepts,
              suggestedDate,
              createdAt: nowLabel,
            };
            nextSuggestion = suggestion;
          }
        }

        return {
          ...prev,
          topics: updatedTopics,
          revisions: updatedRevisions,
          pendingSuggestion: nextSuggestion,
          agentActivity: nextActivity,
          topicStudy: {
            ...prev.topicStudy,
            [activeTopicId]: {
              ...study,
              latestAttempt: attempt,
              pendingRetakeQuiz: null,
            },
          },
        };
      });

      setJustCompletedRevision(completedWaitingRevision);
      setActiveRevisionId(null);
      window.scrollTo({ top: 0, behavior: "auto" });
    },
    [activeTopicId, activeRevisionId, updatePlan]
  );

  const handleAcceptSuggestion = useCallback(() => {
    const nowLabel = formatLocalTimeLabel(new Date());
    updatePlan((prev) => {
      const sug = prev.pendingSuggestion;
      if (!sug) return prev;

      // Guard: at most one waiting revision per topic.
      const alreadyWaiting = prev.revisions.some(
        (r) => r.topicId === sug.topicId && !r.done
      );

      const nextRevisions = alreadyWaiting
        ? prev.revisions
        : [
            ...prev.revisions,
            {
              id: createId("rev"),
              topicId: sug.topicId,
              topicTitle: sug.topicTitle,
              date: sug.suggestedDate,
              minutes: 30,
              addedAt: nowLabel,
              done: false,
              missedConcepts: sug.missedConcepts,
            },
          ];

      const missedText =
        sug.missedConcepts.length > 0
          ? sug.missedConcepts.join(", ")
          : sug.topicTitle;

      const entry: AgentActivityEntry = {
        id: createId("act"),
        createdAt: nowLabel,
        topicId: sug.topicId,
        topicTitle: sug.topicTitle,
        noticed: `You scored ${sug.score} out of ${sug.total} in ${sug.topicTitle}. You missed: ${missedText}.`,
        suggested: `Add a 30-minute revision of ${sug.topicTitle} on ${formatShortDate(sug.suggestedDate)}.`,
        choice: "Yes, update my plan",
        outcome: "Accepted",
      };

      return {
        ...prev,
        revisions: nextRevisions,
        pendingSuggestion: null,
        agentActivity: [entry, ...prev.agentActivity],
      };
    });
  }, [updatePlan]);

  const handleDeclineSuggestion = useCallback(() => {
    const nowLabel = formatLocalTimeLabel(new Date());
    updatePlan((prev) => {
      const sug = prev.pendingSuggestion;
      if (!sug) return prev;

      const missedText =
        sug.missedConcepts.length > 0
          ? sug.missedConcepts.join(", ")
          : sug.topicTitle;

      const entry: AgentActivityEntry = {
        id: createId("act"),
        createdAt: nowLabel,
        topicId: sug.topicId,
        topicTitle: sug.topicTitle,
        noticed: `You scored ${sug.score} out of ${sug.total} in ${sug.topicTitle}. You missed: ${missedText}.`,
        suggested: `Add a 30-minute revision of ${sug.topicTitle} on ${formatShortDate(sug.suggestedDate)}.`,
        choice: "No, keep my plan",
        outcome: "Declined",
      };

      return {
        ...prev,
        pendingSuggestion: null,
        agentActivity: [entry, ...prev.agentActivity],
      };
    });
  }, [updatePlan]);

  const handleStartOver = useCallback(() => {
    clearSavedPlan();
    setPlan(null);
    setActiveTopicId(null);
    setActiveQuizQuestions(null);
    setActiveQuizIsRetake(false);
    setActiveRevisionId(null);
    setJustCompletedRevision(false);
    setTopicError(null);
    setSetupError(null);
    setSetupCanRetry(false);
    setDraft(EMPTY_DRAFT);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const handleBackToPlan = useCallback(() => {
    setActiveTopicId(null);
    setTopicError(null);
    setActiveRevisionId(null);
    setJustCompletedRevision(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const activeTopic =
    plan && activeTopicId
      ? plan.topics.find((t) => t.id === activeTopicId) ?? null
      : null;

  const waitingRevisionForActiveTopic =
    plan && activeTopic
      ? plan.revisions.find((r) => r.topicId === activeTopic.id && !r.done) ??
        null
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#F2EEE6] text-[#131313]">
      {!plan ? (
        <SetupScreen
          draft={draft}
          onDraftChange={setDraft}
          onSubmit={handleCreatePlan}
          isLoading={setupLoading}
          errorMessage={setupError}
          canRetry={setupCanRetry}
          onRetry={handleRetrySetup}
        />
      ) : activeTopic ? (
        <TopicScreen
          subject={plan.subject}
          topic={activeTopic}
          studyData={plan.topicStudy[activeTopic.id]}
          initialMode={topicMode}
          activeQuizQuestions={activeQuizQuestions}
          activeQuizIsRetake={activeQuizIsRetake}
          isLoadingNotes={topicLoadingNotes}
          isLoadingRetake={topicLoadingRetake}
          errorMessage={topicError}
          pendingSuggestion={plan.pendingSuggestion}
          waitingRevision={waitingRevisionForActiveTopic}
          justCompletedRevision={justCompletedRevision}
          onBack={handleBackToPlan}
          onRetryLoadNotes={() => void loadTopicStudy(plan, activeTopic.id)}
          onStartQuiz={handleStartQuizFromNotes}
          onStartRetakeQuiz={() =>
            void startRetakeForTopic(activeTopic.id, activeRevisionId)
          }
          onSubmitQuiz={handleSubmitQuiz}
          onAcceptSuggestion={handleAcceptSuggestion}
          onDeclineSuggestion={handleDeclineSuggestion}
        />
      ) : (
        <PlanScreen
          plan={plan}
          onStudyTopic={handleStudyTopic}
          onRetakeFromRevision={handleRetakeFromRevision}
          onAcceptSuggestion={handleAcceptSuggestion}
          onDeclineSuggestion={handleDeclineSuggestion}
          onStartOver={handleStartOver}
        />
      )}
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ExamPlannerApp />
    </ErrorBoundary>
  );
}
