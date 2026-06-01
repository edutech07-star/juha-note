"use client";

import { useState } from "react";

interface FigureViewProps {
  /** 도형을 만들 문제 텍스트 */
  problemText: string;
}

type GenerateResponse = {
  svg: string | null;
  warnings: string[];
  figureErrors: { rule: string; detail?: string }[];
};

export default function FigureView({ problemText }: FigureViewProps) {
  const [svg, setSvg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tried, setTried] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setNote(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemText }),
      });
      const data: GenerateResponse = await res.json();
      setSvg(data.svg);
      if (!data.svg) {
        setNote(
          data.figureErrors.length > 0
            ? "도형 생성 실패 (검증 오류)"
            : "이 문제에는 도형이 없습니다.",
        );
      }
    } catch {
      setNote("도형 요청 중 오류가 발생했습니다.");
    } finally {
      setTried(true);
      setLoading(false);
    }
  }

  return (
    <div className="mt-3">
      {!svg && (
        <button
          onClick={generate}
          disabled={loading}
          className="neon-btn px-3 py-1 rounded-md text-xs"
        >
          {loading ? "도형 생성 중..." : tried ? "도형 다시 생성" : "📐 도형 보기"}
        </button>
      )}

      {svg && (
        <div className="mt-2 flex justify-center rounded-lg border border-gray-800 bg-black/40 p-2">
          {/* SVG는 서버 렌더러가 생성하고 라벨은 이스케이프됨 */}
          <div dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
      )}

      {note && <p className="mt-2 text-xs text-gray-500">{note}</p>}
    </div>
  );
}
