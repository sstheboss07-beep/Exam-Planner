import { useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  diffDaysLocal,
  formatShortDate,
  getTodayLocalKey,
} from "../lib/dates";
import {
  getDayPlannedMinutes,
  getRevisionDayTopics,
  getTopicDoneCount,
} from "../lib/planner";
import type { PlannedTopic, RevisionItem, StudyPlan } from "../types";
import { AgentSuggestionBox } from "./AgentSuggestionBox";
import { StatusText } from "./StatusText";

interface PlanScreenProps {
  plan: StudyPlan;
  onStudyTopic: (topicId: string) => void;
  onRetakeFromRevision: (revision: RevisionItem) => void;
  onAcceptSuggestion: () => void;
  onDeclineSuggestion: () => void;
  onStartOver: () => void;
}

export function PlanScreen({
  plan,
  onStudyTopic,
  onRetakeFromRevision,
  onAcceptSuggestion,
  onDeclineSuggestion,
  onStartOver,
}: PlanScreenProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const todayKey = getTodayLocalKey();
  const daysLeft = diffDaysLocal(todayKey, plan.examDate);
  const doneCount = getTopicDoneCount(plan.topics);
  const totalTopics = plan.topics.length;
  const progressPercent =
    totalTopics > 0 ? Math.round((doneCount / totalTopics) * 100) : 0;

  const topicMap = new Map<string, PlannedTopic>(
    plan.topics.map((t) => [t.id, t])
  );
  const revisionDayQueue = getRevisionDayTopics(plan);

  const countdownText =
    daysLeft > 1
      ? `${daysLeft} days left`
      : daysLeft === 1
        ? "1 day left"
        : daysLeft === 0
          ? "Exam is today"
          : "Exam date passed";

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="rounded-xl border border-[#DDD7CB] bg-[#FFFFFF] p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-[#131313] sm:text-3xl">
              {plan.subject}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#524E47]">
              <span className="tabular-nums font-semibold text-[#1E3BD8]">
                {countdownText}
              </span>
              <span aria-hidden="true">·</span>
              <span>Exam on {formatShortDate(plan.examDate)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {plan.hoursPerDay} {plan.hoursPerDay === 1 ? "hour" : "hours"}/day
              </span>
            </p>
          </div>

          <div className="shrink-0">
            {!confirmingDelete ? (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="min-h-[42px] rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#131313] transition-colors hover:bg-[#F2EEE6]"
              >
                Start over
              </button>
            ) : null}
          </div>
        </div>

        {confirmingDelete && (
          <div
            role="region"
            aria-label="Confirm delete plan"
            className="mt-5 rounded-lg border border-[#F2C6C6] bg-[#FEF2F2] p-4"
          >
            <p className="text-sm font-semibold text-[#991B1B]">
              Delete this plan?
            </p>
            <p className="mt-1 text-xs text-[#991B1B]">
              This will clear your schedule, saved notes, quiz scores, and agent
              activity from this browser.
            </p>
            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setConfirmingDelete(false);
                  onStartOver();
                }}
                className="min-h-[42px] rounded-lg bg-[#B91C1C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#991B1B]"
              >
                Yes, delete plan
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="min-h-[42px] rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#131313] transition-colors hover:bg-[#F2EEE6]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-semibold text-[#131313]">Progress</span>
            <span className="tabular-nums text-[#524E47]">
              {doneCount} of {totalTopics} topics done
            </span>
          </div>
          <div
            className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E8E2D6]"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${doneCount} of ${totalTopics} topics done`}
          >
            <div
              className="h-full rounded-full bg-[#1E3BD8] transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </header>

      {plan.isTimeShort && (
        <div
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F0D59B] bg-[#FFFBEB] p-4 text-sm text-[#92400E]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">
            Your time is short for this syllabus, so each topic gets less time.
            Add more hours if you can.
          </p>
        </div>
      )}

      {plan.pendingSuggestion && (
        <div className="mt-5">
          <AgentSuggestionBox
            suggestion={plan.pendingSuggestion}
            onAccept={onAcceptSuggestion}
            onDecline={onDeclineSuggestion}
          />
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <section aria-labelledby="schedule-heading" className="lg:col-span-8">
          <h2
            id="schedule-heading"
            className="text-lg font-bold text-[#131313]"
          >
            Day-by-day plan
          </h2>

          <div className="mt-4 space-y-4">
            {plan.days.map((day) => {
              const isToday = day.date === todayKey;
              const scheduledTopics = day.topicIds
                .map((id) => topicMap.get(id))
                .filter((t): t is PlannedTopic => Boolean(t));
              const dayRevisions = plan.revisions.filter(
                (r) => r.date === day.date
              );
              const totalMinutes = getDayPlannedMinutes(plan, day.date);

              return (
                <article
                  key={day.date}
                  className={`overflow-hidden rounded-xl bg-[#FFFFFF] ${
                    isToday
                      ? "border-2 border-[#1E3BD8]"
                      : "border border-[#DDD7CB]"
                  }`}
                >
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5 ${
                      isToday
                        ? "bg-[#1E3BD8] text-white"
                        : "border-b border-[#EDE8DE] bg-[#FAF8F4] text-[#131313]"
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h3 className="text-base font-bold">
                        {formatShortDate(day.date)}
                      </h3>
                      <span
                        className={`text-xs font-medium ${
                          isToday ? "text-[#E4E9FF]" : "text-[#524E47]"
                        }`}
                      >
                        {isToday ? "Today · " : ""}
                        {day.kind === "revision"
                          ? "Revision day"
                          : "Learning day"}
                      </span>
                    </div>
                    <span
                      className={`tabular-nums text-sm font-semibold ${
                        isToday ? "text-white" : "text-[#524E47]"
                      }`}
                    >
                      {totalMinutes} min
                    </span>
                  </div>

                  <div className="divide-y divide-[#EDE8DE] px-4 sm:px-5">
                    {day.kind === "learning" &&
                      scheduledTopics.length === 0 &&
                      dayRevisions.length === 0 && (
                        <p className="py-5 text-sm text-[#524E47]">
                          Light day. Revise or rest.
                        </p>
                      )}

                    {day.kind === "learning" &&
                      scheduledTopics.map((topic) => (
                        <div
                          key={topic.id}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-base font-semibold leading-snug text-[#131313]">
                              {topic.title}
                            </p>
                            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#524E47]">
                              {topic.unit && (
                                <>
                                  <span>{topic.unit}</span>
                                  <span aria-hidden="true">·</span>
                                </>
                              )}
                              <span>{topic.difficulty}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {topic.minutes} min
                              </span>
                              <span aria-hidden="true">·</span>
                              <StatusText status={topic.status} />
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onStudyTopic(topic.id)}
                            className="min-h-[44px] w-full shrink-0 rounded-lg bg-[#1E3BD8] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#172FB0] sm:w-auto"
                          >
                            Study
                          </button>
                        </div>
                      ))}

                    {dayRevisions.map((rev) => {
                      const topic = topicMap.get(rev.topicId);
                      return (
                        <div
                          key={rev.id}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#1E3BD8]">
                              Added by agent
                            </p>
                            <p className="mt-0.5 text-base font-semibold leading-snug text-[#131313]">
                              Revision: {rev.topicTitle}
                            </p>
                            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#524E47]">
                              <span className="tabular-nums">
                                {rev.minutes} min
                              </span>
                              <span aria-hidden="true">·</span>
                              {topic ? (
                                <StatusText status={topic.status} />
                              ) : null}
                              {rev.done && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                                    <CheckCircle2
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    Done
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              rev.done
                                ? onStudyTopic(rev.topicId)
                                : onRetakeFromRevision(rev)
                            }
                            className={`min-h-[44px] w-full shrink-0 rounded-lg px-5 py-2 text-sm font-semibold transition-colors sm:w-auto ${
                              rev.done
                                ? "border border-[#C8C0B1] bg-[#FFFFFF] text-[#131313] hover:bg-[#F2EEE6]"
                                : "bg-[#1E3BD8] text-white hover:bg-[#172FB0]"
                            }`}
                          >
                            {rev.done ? "Open topic" : "Retake quiz"}
                          </button>
                        </div>
                      );
                    })}

                    {day.kind === "revision" && (
                      <div className="py-4">
                        <p className="text-xs font-medium text-[#524E47]">
                          Weak and Not started topics come first, then Okay
                          topics.
                        </p>
                        {revisionDayQueue.length === 0 ? (
                          <p className="mt-3 text-sm text-[#15803D]">
                            All topics are Strong. Do a light skim before the
                            exam.
                          </p>
                        ) : (
                          <ul className="mt-3 divide-y divide-[#F0ECE3]">
                            {revisionDayQueue.map((topic) => (
                              <li
                                key={`rev-list-${day.date}-${topic.id}`}
                                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-[#131313]">
                                    {topic.title}
                                  </p>
                                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#524E47]">
                                    {topic.unit && (
                                      <>
                                        <span>{topic.unit}</span>
                                        <span aria-hidden="true">·</span>
                                      </>
                                    )}
                                    <StatusText status={topic.status} />
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onStudyTopic(topic.id)}
                                  className="min-h-[40px] w-full shrink-0 rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-4 py-1.5 text-sm font-semibold text-[#131313] transition-colors hover:bg-[#F2EEE6] sm:w-auto"
                                >
                                  Study
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <aside
          aria-labelledby="activity-heading"
          className="rounded-xl border border-[#DDD7CB] bg-[#FFFFFF] p-5 lg:col-span-4"
        >
          <h2
            id="activity-heading"
            className="text-lg font-bold text-[#131313]"
          >
            Agent activity
          </h2>

          {plan.agentActivity.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-[#524E47]">
              No activity yet. After you take a topic quiz, what the agent
              noticed, suggested, and what you chose will appear here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#EDE8DE]">
              {plan.agentActivity.map((entry) => {
                const outcomeColor =
                  entry.outcome === "Accepted"
                    ? "text-[#1E3BD8]"
                    : entry.outcome === "Declined"
                      ? "text-[#B45309]"
                      : entry.outcome === "On track"
                        ? "text-[#15803D]"
                        : "text-[#524E47]";

                return (
                  <li key={entry.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className={`text-xs font-semibold ${outcomeColor}`}>
                        {entry.outcome}
                      </span>
                      <span className="text-xs text-[#524E47]">
                        {entry.createdAt}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#131313]">
                      <span className="font-semibold">Noticed:</span>{" "}
                      {entry.noticed}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#524E47]">
                      <span className="font-semibold text-[#131313]">
                        Suggestion:
                      </span>{" "}
                      {entry.suggested}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#524E47]">
                      <span className="font-semibold text-[#131313]">
                        Your choice:
                      </span>{" "}
                      {entry.choice}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </main>
  );
}
