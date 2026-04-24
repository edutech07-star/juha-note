"use client";

const SUBJECTS = ["국어", "영어", "수학", "과학", "역사"] as const;
export type Subject = (typeof SUBJECTS)[number];

interface SubjectSelectorProps {
  selected: Subject | null;
  onChange: (subject: Subject) => void;
}

export default function SubjectSelector({ selected, onChange }: SubjectSelectorProps) {
  return (
    <div className="flex flex-wrap gap-3 justify-center">
      {SUBJECTS.map((subject) => (
        <button
          key={subject}
          onClick={() => onChange(subject)}
          className={`neon-btn px-6 py-2 rounded-full text-sm tracking-wider ${
            selected === subject ? "neon-btn-active" : ""
          }`}
        >
          {subject}
        </button>
      ))}
    </div>
  );
}
