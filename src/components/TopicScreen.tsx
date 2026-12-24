import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { formatShortDate } from "../lib/dates";
import type {
  AgentSuggestion,
  PlannedTopic,
  QuizQuestion,
  RevisionItem,
  TopicStudyData,
} from "../types";
import { AgentSuggestionBox } from "./AgentSuggestionBox";
import { StatusText } from "./StatusText";

export type TopicViewMode = "notes" | "quiz" | "result";

interface TopicScreenProps {
  subject: string;
  topic: PlannedTopic;
  studyData: TopicStudyData | undefined;
  initialMode: TopicViewMode;
  activeQuizQuestions: QuizQuestion[] | null;
  activeQuizIsRetake: boolean;
  isLoadingNotes: boolean;
  isLoadingRetake: boolean;
  errorMessage: string | null;
  pendingSuggestion: AgentSuggestion | null;
  waitingRevision: RevisionItem | null;
  justCompletedRevision: boolean;
  onBack: () => void;
  onRetryLoadNotes: () => void;
  onStartQuiz: () => void;
  onStartRetakeQuiz: () => void;
  onSubmitQuiz: (
    questions: QuizQuestion[],
    selectedIndices: number[],
    isRetake: boolean
  ) => void;
  onAcceptSuggestion: () => void;
  onDeclineSuggestion: () => void;
}

export function TopicScreen({
  subject,
  topic,
  studyData,
  initialMode,
  activeQuizQuestions,
  activeQuizIsRetake,
  isLoadingNotes,
  isLoadingRetake,
  errorMessage,
  pendingSuggestion,
  waitingRevision,
  justCompletedRevision,
  onBack,
  onRetryLoadNotes,
  onStartQuiz,
  onStartRetakeQuiz,
  onSubmitQuiz,
  onAcceptSuggestion,
  onDeclineSuggestion,
}: TopicScreenProps) {
  const [mode, setMode] = useState<TopicViewMode>(initialMode);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    setMode(initialMode);
    if (initialMode === "quiz") {
      setAnswers({});
    }
  }, [initialMode, activeQuizQuestions]);

  const quizQuestions =
    activeQuizQuestions ?? studyData?.initialQuiz ?? [];
  const allAnswered =
    quizQuestions.length === 5 &&
    quizQuestions.every((_, idx) => typeof answers[idx] === "number");
  const answeredCount = Object.keys(answers).length;

  const latestAttempt = studyData?.latestAttempt ?? null;
  const canRetake =
    latestAttempt !== null &&
    (topic.status === "Weak" || topic.status === "Okay");
  const suggestionForTopic =
    pendingSuggestion && pendingSuggestion.topicId === topic.id
      ? pendingSuggestion
      : null;

  function handleQuizSubmit() {
    if (!allAnswered) return;
    const selectedIndices = quizQuestions.map((_, idx) => answers[idx]);
    onSubmitQuiz(quizQuestions, selectedIndices, activeQuizIsRetake);
    setMode("result");
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[42px] items-center gap-2 text-sm font-semibold text-[#1E3BD8] transition-colors hover:text-[#172FB0]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to plan</span>
      </button>

      <header className="mt-4 rounded-xl border border-[#DDD7CB] bg-[#FFFFFF] p-5 sm:p-6">
        <p className="text-xs font-medium text-[#524E47]">{subject}</p>
        <h1 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight text-[#131313] sm:text-3xl">
          {topic.title}
        </h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#524E47] sm:text-sm">
          {topic.unit && (
            <>
              <span>{topic.unit}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{topic.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{topic.minutes} min</span>
          <span aria-hidden="true">·</span>
          <StatusText status={topic.status} />
        </p>
      </header>

      {(isLoadingNotes || isLoadingRetake) && (
        <section
          aria-live="polite"
          className="mt-5 flex flex-col items-center justify-center rounded-xl border border-[#DDD7CB] bg-[#FFFFFF] px-5 py-12 text-center"
        >
          <Loader2
            className="h-6 w-6 animate-spin text-[#1E3BD8]"
            aria-hidden="true"
          />
          <p className="mt-3 text-base font-semibold text-[#131313]">
            {isLoadingRetake
              ? "Writing 5 new quiz questions..."
              : "Writing your notes and quiz..."}
          </p>
          <p className="mt-1 text-sm text-[#524E47]">
            This usually takes a few seconds.
          </p>
        </section>
      )}

      {!isLoadingNotes && !isLoadingRetake && errorMessage && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#F2C6C6] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-medium leading-relaxed">{errorMessage}</p>
              <button
                type="button"
                onClick={
                  studyData ? onStartRetakeQuiz : onRetryLoadNotes
                }
                className="mt-3 min-h-[42px] rounded-lg border border-[#B91C1C] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {!isLoadingNotes && !isLoadingRetake && studyData && mode === "notes" && (
        <div className="mt-5 space-y-5">
          <section className="rounded-xl border border-[#DDD7CB] bg-[#FFFFFF] p-5 sm:p-7">
            <h2 className="text-lg font-bold text-[#131313]">Summary</h2>
            <p className="mt-2.5 text-base leading-relaxed text-[#131313]">
              {studyData.notes.summary}
            </p>

            <div className="mt-6 border-t border-[#EDE8DE] pt-6">
              <h2 className="text-lg font-bold text-[#131313]">Key points</h2>
              <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#131313] sm:text-base">
                {studyData.notes.keyPoints.map((point, idx) => (
                  <li key={`kp-${idx}`} className="flex gap-3">
                    <span className="tabular-nums font-bold text-[#1E3BD8]">
                      {idx + 1}.
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-6 border-t border-[#EDE8DE] pt-6">
              <h2 className="text-lg font-bold text-[#131313]">Key terms</h2>
              <dl className="mt-3 divide-y divide-[#F0ECE3]">
                {studyData.notes.keyTerms.map((item, idx) => (
                  <div key={`kt-${idx}`} className="py-3 first:pt-0 last:pb-0">
                    <dt className="text-sm font-bold text-[#131313] sm:text-base">
                      {item.term}
                    </dt>
                    <dd className="mt-0.5 text-sm leading-relaxed text-[#524E47]">
                      {item.meaning}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-6 rounded-lg border border-[#DDD7CB] bg-[#FAF8F4] p-4">
              <h2 className="text-sm font-bold text-[#131313]">Exam tip</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#131313]">
                {studyData.notes.examTip}
              </p>
            </div>
          </section>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                onStartQuiz();
                setMode("quiz");
              }}
              className="min-h-[48px] w-full rounded-lg bg-[#1E3BD8] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#172FB0] sm:w-auto"
            >
              Start quiz
            </button>

            {latestAttempt && (
              <button
                type="button"
                onClick={() => setMode("result")}
                className="min-h-[48px] w-full rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-6 py-3 text-base font-semibold text-[#131313] transition-colors hover:bg-[#F2EEE6] sm:w-auto"
              >
                View last result
              </button>
            )}

            {canRetake && (
              <button
                type="button"
                onClick={onStartRetakeQuiz}
                className="min-h-[48px] w-full rounded-lg border border-[#1E3BD8] bg-[#FFFFFF] px-6 py-3 text-base font-semibold text-[#1E3BD8] transition-colors hover:bg-[#EAEEFA] sm:w-auto"
              >
                Retake quiz
              </button>
            )}
          </div>
        </div>
      )}

      {!isLoadingNotes && !isLoadingRetake && studyData && mode === "quiz" && (
        <section
          aria-labelledby="quiz-heading"
          className="mt-5 rounded-xl border border-[#DDD7CB] bg-[#FFFFFF] p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="quiz-heading" className="text-lg font-bold text-[#131313]">
              {activeQuizIsRetake ? "Revision quiz" : "Topic quiz"}
            </h2>
            <span className="tabular-nums text-xs font-medium text-[#524E47]">
              {answeredCount} of {quizQuestions.length} answered
            </span>
          </div>

          <div className="mt-6 space-y-7">
            {quizQuestions.map((q, qIdx) => (
              <fieldset
                key={q.id}
                className="border-t border-[#EDE8DE] pt-6 first:border-t-0 first:pt-0"
              >
                <legend className="text-base font-semibold leading-snug text-[#131313]">
                  <span className="tabular-nums mr-1.5 text-[#1E3BD8]">
                    {qIdx + 1}.
                  </span>
                  {q.question}
                </legend>
                <div className="mt-3 space-y-2">
                  {q.options.map((opt, oIdx) => {
                    const checked = answers[qIdx] === oIdx;
                    const inputId = `${q.id}-opt-${oIdx}`;
                    return (
                      <label
                        key={inputId}
                        htmlFor={inputId}
                        className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm leading-snug transition-colors sm:text-base ${
                          checked
                            ? "border-[#1E3BD8] bg-[#EAEEFA] text-[#131313]"
                            : "border-[#DDD7CB] bg-[#FFFFFF] text-[#131313] hover:bg-[#FAF8F4]"
                        }`}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name={`question-${q.id}`}
                          value={oIdx}
                          checked={checked}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                          }
                          className="h-4 w-4 shrink-0 accent-[#1E3BD8]"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3 border-t border-[#EDE8DE] pt-6 sm:flex-row">
            <button
              type="button"
              disabled={!allAnswered}
              onClick={handleQuizSubmit}
              className="min-h-[48px] w-full rounded-lg bg-[#1E3BD8] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#172FB0] disabled:cursor-not-allowed disabled:bg-[#C8C0B1] disabled:text-[#524E47] sm:w-auto"
            >
              Submit
            </button>
            <button
              type="button"
              onClick={() => setMode("notes")}
              className="min-h-[48px] w-full rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-6 py-3 text-base font-semibold text-[#131313] transition-colors hover:bg-[#F2EEE6] sm:w-auto"
            >
              Read notes again
            </button>
          </div>
        </section>
      )}

      {!isLoadingNotes &&
        !isLoadingRetake &&
        studyData &&
        mode === "result" &&
        latestAttempt && (
          <div className="mt-5 space-y-5">
            <section className="rounded-xl border border-[#DDD7CB] bg-[#FFFFFF] p-5 sm:p-7">
              <p className="text-xs font-medium text-[#524E47]">
                {latestAttempt.isRetake ? "Revision quiz result" : "Quiz result"}
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="tabular-nums text-3xl font-extrabold text-[#131313]">
                  {latestAttempt.score} out of {latestAttempt.total}
                </h2>
                <StatusText
                  status={topic.status}
                  className="text-base"
                />
              </div>

              {latestAttempt.score >= 3 && (
                <p className="mt-3 text-sm font-medium text-[#15803D] sm:text-base">
                  {justCompletedRevision
                    ? "Good. This topic is on track. Your waiting revision is marked done."
                    : "Good. This topic is on track."}
                </p>
              )}

              {latestAttempt.score <= 2 &&
                !suggestionForTopic &&
                waitingRevision && (
                  <p className="mt-3 text-sm text-[#524E47]">
                    A 30-minute revision of {topic.title} is already waiting on{" "}
                    <span className="font-semibold text-[#131313]">
                      {formatShortDate(waitingRevision.date)}
                    </span>
                    .
                  </p>
                )}
            </section>

            {suggestionForTopic && (
              <AgentSuggestionBox
                suggestion={suggestionForTopic}
                onAccept={onAcceptSuggestion}
                onDecline={onDeclineSuggestion}
              />
            )}

            <section className="rounded-xl border border-[#DDD7CB] bg-[#FFFFFF] p-5 sm:p-7">
              <h3 className="text-lg font-bold text-[#131313]">
                Answer review
              </h3>
              <div className="mt-4 divide-y divide-[#EDE8DE]">
                {latestAttempt.questions.map((q, idx) => {
                  const pickedIndex = latestAttempt.selectedIndices[idx];
                  const isCorrect = pickedIndex === q.correctIndex;
                  const userAnswer =
                    typeof pickedIndex === "number"
                      ? q.options[pickedIndex] ?? "Not answered"
                      : "Not answered";
                  const correctAnswer = q.options[q.correctIndex] ?? "";

                  return (
                    <div
                      key={`${q.id}-review`}
                      className="py-5 first:pt-2 last:pb-0"
                    >
                      <p className="flex flex-wrap items-baseline gap-x-2 text-xs font-semibold">
                        <span
                          className={
                            isCorrect ? "text-[#15803D]" : "text-[#B91C1C]"
                          }
                        >
                          {isCorrect ? "Correct" : "Incorrect"}
                        </span>
                        <span className="text-[#524E47]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-medium text-[#524E47]">
                          {q.concept}
                        </span>
                      </p>
                      <p className="mt-1 text-base font-semibold leading-snug text-[#131313]">
                        <span className="tabular-nums mr-1.5 text-[#1E3BD8]">
                          {idx + 1}.
                        </span>
                        {q.question}
                      </p>
                      <div className="mt-2.5 space-y-1 text-sm leading-relaxed">
                        <p className="text-[#131313]">
                          <span className="font-semibold">Your answer:</span>{" "}
                          <span
                            className={
                              isCorrect ? "text-[#15803D]" : "text-[#B91C1C]"
                            }
                          >
                            {userAnswer}
                          </span>
                        </p>
                        {!isCorrect && (
                          <p className="text-[#131313]">
                            <span className="font-semibold">
                              Correct answer:
                            </span>{" "}
                            <span className="text-[#15803D]">
                              {correctAnswer}
                            </span>
                          </p>
                        )}
                        <p className="pt-1 text-[#524E47]">
                          <span className="font-semibold text-[#131313]">
                            Why:
                          </span>{" "}
                          {q.explanation}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onBack}
                className="min-h-[48px] w-full rounded-lg bg-[#1E3BD8] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#172FB0] sm:w-auto"
              >
                Back to plan
              </button>
              <button
                type="button"
                onClick={() => setMode("notes")}
                className="min-h-[48px] w-full rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-6 py-3 text-base font-semibold text-[#131313] transition-colors hover:bg-[#F2EEE6] sm:w-auto"
              >
                Read notes
              </button>
              {canRetake && (
                <button
                  type="button"
                  onClick={onStartRetakeQuiz}
                  className="min-h-[48px] w-full rounded-lg border border-[#1E3BD8] bg-[#FFFFFF] px-6 py-3 text-base font-semibold text-[#1E3BD8] transition-colors hover:bg-[#EAEEFA] sm:w-auto"
                >
                  Retake quiz
                </button>
              )}
            </div>
          </div>
        )}
    </main>
  );
}
