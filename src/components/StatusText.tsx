import type { TopicStatus } from "../types";

interface StatusTextProps {
  status: TopicStatus;
  className?: string;
}

const STATUS_CLASS: Record<TopicStatus, string> = {
  "Not started": "text-[#524E47]",
  Weak: "text-[#B91C1C]",
  Okay: "text-[#B45309]",
  Strong: "text-[#15803D]",
};

export function StatusText({ status, className = "" }: StatusTextProps) {
  return (
    <span className={`font-semibold ${STATUS_CLASS[status]} ${className}`}>
      {status}
    </span>
  );
}
