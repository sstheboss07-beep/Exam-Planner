import { formatShortDate } from "../lib/dates";
import type { AgentSuggestion } from "../types";

interface AgentSuggestionBoxProps {
  suggestion: AgentSuggestion;
  onAccept: () => void;
  onDecline: () => void;
}

export function AgentSuggestionBox({
  suggestion,
  onAccept,
  onDecline,
}: AgentSuggestionBoxProps) {
  const missedLabel =
    suggestion.missedConcepts.length > 0
      ? suggestion.missedConcepts.join(", ")
      : suggestion.topicTitle;

  const formattedDate = formatShortDate(suggestion.suggestedDate);

  return (
    <section
      aria-label="Agent suggestion"
      className="rounded-xl border-2 border-[#1E3BD8] bg-[#FFFFFF] p-5 sm:p-6"
    >
      <p className="text-xs font-bold uppercase tracking-wide text-[#1E3BD8]">
        Agent suggestion
      </p>

      <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#131313] sm:text-base">
        <p>
          <span className="font-semibold">Noticed:</span> You scored{" "}
          <span className="tabular-nums font-semibold">
            {suggestion.score} out of {suggestion.total}
          </span>{" "}
          in {suggestion.topicTitle}. You missed: {missedLabel}.
        </p>
        <p>
          <span className="font-semibold">Suggestion:</span> Add a 30-minute
          revision of {suggestion.topicTitle} on {formattedDate}.
        </p>
        <p>
          <span className="font-semibold">Question:</span> Should I update your
          plan?
        </p>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onAccept}
          className="min-h-[46px] w-full rounded-lg bg-[#1E3BD8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#172FB0] sm:w-auto"
        >
          Yes, update my plan
        </button>
        <button
          type="button"
          onClick={onDecline}
          className="min-h-[46px] w-full rounded-lg border border-[#C8C0B1] bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#131313] transition-colors hover:bg-[#F2EEE6] sm:w-auto"
        >
          No, keep my plan
        </button>
      </div>
    </section>
  );
}
