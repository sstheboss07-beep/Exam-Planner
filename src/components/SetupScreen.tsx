import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import {
  addDaysToKey,
  getTodayLocalKey,
  isValidExamDateRange,
} from "../lib/dates";
import {
  SAMPLE_HOURS_PER_DAY,
  SAMPLE_SUBJECT,
  SAMPLE_SYLLABUS,
} from "../lib/planner";
import type { SetupDraft } from "../types";

interface SetupScreenProps {
  draft: SetupDraft;
  onDraftChange: (draft: SetupDraft) => void;
  onSubmit: (draft: SetupDraft) => Promise<void>;
  isLoading: boolean;
  errorMessage: string | null;
  canRetry: boolean;
  onRetry: () => void;
}

export function SetupScreen({
  draft,
  onDraftChange,
  onSubmit,
  isLoading,
  errorMessage,
  canRetry,
  onRetry,
}: SetupScreenProps) {
  const [validationErrors, setValidationErrors] = useState<{
    subject?: string;
    syllabus?: string;
    examDate?: string;
    hoursPerDay?: string;
  }>({});

  const todayKey = getTodayLocalKey();
  const minDate = addDaysToKey(todayKey, 1);
  const maxDate = addDaysToKey(todayKey, 90);

  function handleTrySample() {
    setValidationErrors({});
    onDraftChange({
      subject: SAMPLE_SUBJECT,
      syllabus: SAMPLE_SYLLABUS,
      examDate: addDaysToKey(getTodayLocalKey(), 10),
      hoursPerDay: SAMPLE_HOURS_PER_DAY,
    });
  }

  function validate(current: SetupDraft): boolean {
    const errors: {
      subject?: string;
      syllabus?: string;
      examDate?: string;
      hoursPerDay?: string;
    } = {};

    const trimmedSubject = current.subject.trim();
    const trimmedSyllabus = current.syllabus.trim();

    if (!trimmedSubject) {
      errors.subject = "Please enter the subject name.";
    } else if (trimmedSubject.length > 160) {
      errors.subject = "Keep the subject name under 160 characters.";
    }

    if (trimmedSyllabus.length < 40) {
      errors.syllabus =
        "Please paste at least 40 characters of your syllabus.";
    } else if (trimmedSyllabus.length > 8000) {
      errors.syllabus = "Syllabus must be 8,000 characters or fewer.";
    }

    const dateCheck = isValidExamDateRange(current.examDate);
    if (!dateCheck.valid) {
      errors.examDate = dateCheck.error;
    }

    if (
      !Number.isInteger(current.hoursPerDay) ||
      current.hoursPerDay < 1 ||
      current.hoursPerDay > 8
    ) {
      errors.hoursPerDay = "Choose between 1 and 8 study hours per day.";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (isLoading) return;
    if (!validate(draft)) return;
    await onSubmit({
      subject: draft.subject.trim(),
      syllabus: draft.syllabus.trim(),
      examDate: draft.examDate,
      hoursPerDay: draft.hoursPerDay,
    });
  }

  const syllabusLength = draft.syllabus.length;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
        <div className="lg:col-span-5 lg:pt-4">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#131313] sm:text-4xl">
            Exam Planner Agent
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#524E47]">
            Paste the syllabus of one subject and choose your exam date. Get a
            day-by-day plan with short notes and a 5-question quiz for every
            topic.
          </p>
          <div className="mt-8 hidden space-y-5 border-t border-[#DDD7CB] pt-6 text-sm text-[#524E47] lg:block">
            <div>
              <p className="font-semibold text-[#131313]">Clear daily schedule</p>
              <p className="mt-1 leading-relaxed">
                Dates, study minutes, revision days, and quiz scores are
                calculated directly in code so your plan stays exact.
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#131313]">Notes and 5-question quizzes</p>
              <p className="mt-1 leading-relaxed">
                Each topic opens simple undergraduate notes and five practice
                questions saved in your browser.
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#131313]">Revision only with your yes</p>
              <p className="mt-1 leading-relaxed">
                If you score 2 or less on a topic, the agent suggests a
                30-minute revision slot and waits for your approval.
              </p>
            </div>
          </div>
        </div>

        <section
          aria-labelledby="setup-form-heading"
          className="rounded-xl border border-[#DDD7CB] bg-[#FFFFFF] p-5 sm:p-7 lg:col-span-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="setup-form-heading"
              className="text-xl font-bold text-[#131313]"
            >
              Set up your subject
            </h2>
            <button
              type="button"
              onClick={handleTrySample}
              disabled={isLoading}
              className="min-h-[40px] text-sm font-semibold text-[#1E3BD8] underline underline-offset-4 transition-colors hover:text-[#172FB0] disabled:opacity-50"
            >
              Try a sample
            </button>
          </div>

          <form onSubmit={handleFormSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="subject-input"
                className="block text-sm font-semibold text-[#131313]"
              >
                Subject name
              </label>
              <input
                id="subject-input"
                type="text"
                required
                maxLength={160}
                disabled={isLoading}
                value={draft.subject}
                onChange={(e) => {
                  onDraftChange({ ...draft, subject: e.target.value });
                  if (validationErrors.subject) {
                    setValidationErrors((prev) => ({
                      ...prev,
                      subject: undefined,
                    }));
                  }
                }}
                placeholder="For example, Operating Systems"
                className="mt-2 min-h-[46px] w-full rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-3.5 py-2.5 text-base text-[#131313] placeholder:text-[#787268] disabled:bg-[#F2EEE6]"
                aria-invalid={Boolean(validationErrors.subject)}
                aria-describedby={
                  validationErrors.subject ? "subject-error" : undefined
                }
              />
              {validationErrors.subject && (
                <p
                  id="subject-error"
                  className="mt-1.5 text-sm font-medium text-[#B91C1C]"
                >
                  {validationErrors.subject}
                </p>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label
                  htmlFor="syllabus-input"
                  className="block text-sm font-semibold text-[#131313]"
                >
                  Syllabus
                </label>
                <span className="tabular-nums text-xs text-[#524E47]">
                  {syllabusLength} / 8000 characters
                </span>
              </div>
              <p
                id="syllabus-helper"
                className="mt-1 text-xs leading-relaxed text-[#524E47]"
              >
                Paste only the syllabus. No marks, phone numbers or personal
                details.
              </p>
              <textarea
                id="syllabus-input"
                required
                rows={7}
                maxLength={8000}
                disabled={isLoading}
                value={draft.syllabus}
                onChange={(e) => {
                  onDraftChange({ ...draft, syllabus: e.target.value });
                  if (validationErrors.syllabus) {
                    setValidationErrors((prev) => ({
                      ...prev,
                      syllabus: undefined,
                    }));
                  }
                }}
                placeholder="Unit 1: Topics&#10;Unit 2: Topics"
                className="mt-2 w-full rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-3.5 py-3 text-base leading-relaxed text-[#131313] placeholder:text-[#787268] disabled:bg-[#F2EEE6]"
                aria-invalid={Boolean(validationErrors.syllabus)}
                aria-describedby={
                  validationErrors.syllabus
                    ? "syllabus-helper syllabus-error"
                    : "syllabus-helper"
                }
              />
              {validationErrors.syllabus && (
                <p
                  id="syllabus-error"
                  className="mt-1.5 text-sm font-medium text-[#B91C1C]"
                >
                  {validationErrors.syllabus}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="exam-date-input"
                  className="block text-sm font-semibold text-[#131313]"
                >
                  Exam date
                </label>
                <input
                  id="exam-date-input"
                  type="date"
                  required
                  min={minDate}
                  max={maxDate}
                  disabled={isLoading}
                  value={draft.examDate}
                  onChange={(e) => {
                    onDraftChange({ ...draft, examDate: e.target.value });
                    if (validationErrors.examDate) {
                      setValidationErrors((prev) => ({
                        ...prev,
                        examDate: undefined,
                      }));
                    }
                  }}
                  className="mt-2 min-h-[46px] w-full rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-3.5 py-2.5 text-base text-[#131313] disabled:bg-[#F2EEE6]"
                  aria-invalid={Boolean(validationErrors.examDate)}
                  aria-describedby={
                    validationErrors.examDate ? "exam-date-error" : "exam-date-help"
                  }
                />
                <p id="exam-date-help" className="mt-1 text-xs text-[#524E47]">
                  Tomorrow up to 90 days from today.
                </p>
                {validationErrors.examDate && (
                  <p
                    id="exam-date-error"
                    className="mt-1.5 text-sm font-medium text-[#B91C1C]"
                  >
                    {validationErrors.examDate}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="hours-input"
                  className="block text-sm font-semibold text-[#131313]"
                >
                  Study hours per day
                </label>
                <select
                  id="hours-input"
                  disabled={isLoading}
                  value={draft.hoursPerDay}
                  onChange={(e) => {
                    onDraftChange({
                      ...draft,
                      hoursPerDay: Number(e.target.value),
                    });
                    if (validationErrors.hoursPerDay) {
                      setValidationErrors((prev) => ({
                        ...prev,
                        hoursPerDay: undefined,
                      }));
                    }
                  }}
                  className="mt-2 min-h-[46px] w-full rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-3.5 py-2.5 text-base text-[#131313] disabled:bg-[#F2EEE6]"
                  aria-invalid={Boolean(validationErrors.hoursPerDay)}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((h) => (
                    <option key={h} value={h}>
                      {h} {h === 1 ? "hour" : "hours"} per day
                    </option>
                  ))}
                </select>
                {validationErrors.hoursPerDay && (
                  <p className="mt-1.5 text-sm font-medium text-[#B91C1C]">
                    {validationErrors.hoursPerDay}
                  </p>
                )}
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-[#F2C6C6] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-relaxed">{errorMessage}</p>
                    {canRetry && !isLoading && (
                      <button
                        type="button"
                        onClick={onRetry}
                        className="mt-3 min-h-[40px] rounded-lg border border-[#B91C1C] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                      >
                        Try again
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
              <button
                type="submit"
                disabled={isLoading}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#1E3BD8] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#172FB0] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto sm:flex-1"
              >
                {isLoading && (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isLoading ? "Reading your syllabus..." : "Make my plan"}
                </span>
              </button>
              <button
                type="button"
                onClick={handleTrySample}
                disabled={isLoading}
                className="min-h-[48px] w-full rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-6 py-3 text-base font-semibold text-[#131313] transition-colors hover:bg-[#F2EEE6] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                Try a sample
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
