"use client";

const COUNTS = [3, 5, 7, 10] as const;

interface ProblemCountSelectorProps {
  count: number;
  onChange: (count: number) => void;
}

export default function ProblemCountSelector({ count, onChange }: ProblemCountSelectorProps) {
  return (
    <div className="flex items-center gap-3 flex-wrap justify-center">
      <span className="text-gray-400 text-sm">유사 문제 개수:</span>
      {COUNTS.map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className={`neon-btn w-12 h-10 rounded-lg text-sm ${count === n ? "neon-btn-active" : ""}`}
        >
          {n}개
        </button>
      ))}
    </div>
  );
}
