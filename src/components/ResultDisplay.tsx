"use client";

import { useState } from "react";
import FigureView from "@/components/FigureView";

export interface AnalysisResult {
  topic: string;
  concept_summary: string;
  concepts: string[];
  similar_problems: { question: string; answer: string; explanation: string }[];
  fill_in_the_blank: { question: string; answer: string }[];
}

interface ResultDisplayProps {
  result: AnalysisResult;
}

export default function ResultDisplay({ result }: ResultDisplayProps) {
  const [revealedSimilar, setRevealedSimilar] = useState<Set<number>>(new Set());
  const [revealedFill, setRevealedFill] = useState<Set<number>>(new Set());

  function toggleSimilar(i: number) {
    setRevealedSimilar((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  }

  function toggleFill(i: number) {
    setRevealedFill((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  }

  return (
    <div className="space-y-6 mt-8">
      {/* 주제 및 개념 요약 */}
      <div className="result-card rounded-xl p-6">
        <h3 className="text-lg font-bold mb-3 text-gray-200 border-b border-gray-700 pb-2">
          📌 주제 분석
        </h3>
        <p className="text-gray-100 font-semibold text-base mb-3">
          {result.topic}
        </p>
        <p className="text-gray-300 text-sm leading-relaxed mb-4">
          {result.concept_summary}
        </p>
        <div className="flex flex-wrap gap-2">
          {result.concepts.map((c, i) => (
            <span
              key={i}
              className="px-3 py-1 rounded-full text-xs"
              style={{
                border: "1px solid rgba(192,192,192,0.4)",
                color: "#c0c0c0",
                boxShadow: "0 0 6px rgba(192,192,192,0.2)",
              }}
            >
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* 유사 문제 */}
      <div className="result-card rounded-xl p-6">
        <h3 className="text-lg font-bold mb-4 text-gray-200 border-b border-gray-700 pb-2">
          📝 유사 문제 ({result.similar_problems.length}개)
        </h3>
        <div className="space-y-4">
          {result.similar_problems.map((p, i) => (
            <div key={i} className="bg-black/40 rounded-lg p-4 border border-gray-800">
              <p className="text-sm text-gray-400 mb-1">문제 {i + 1}</p>
              <p className="text-gray-100 text-sm leading-relaxed mb-3">{p.question}</p>
              <FigureView problemText={p.question} />
              <button
                onClick={() => toggleSimilar(i)}
                className="neon-btn px-4 py-1.5 rounded-md text-xs mt-3"
              >
                {revealedSimilar.has(i) ? "정답 숨기기" : "정답 보기"}
              </button>
              {revealedSimilar.has(i) && (
                <div className="mt-3 space-y-1">
                  <p className="text-xs">
                    <span className="text-gray-500">정답: </span>
                    <span className="text-gray-200 font-semibold">{p.answer}</span>
                  </p>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    <span className="text-gray-500">해설: </span>
                    {p.explanation}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 빈칸 뚫기 문제 */}
      <div className="result-card rounded-xl p-6">
        <h3 className="text-lg font-bold mb-4 text-gray-200 border-b border-gray-700 pb-2">
          🔲 핵심 개념 빈칸 채우기 (10개)
        </h3>
        <div className="space-y-3">
          {result.fill_in_the_blank.map((p, i) => (
            <div key={i} className="bg-black/40 rounded-lg p-4 border border-gray-800">
              <p className="text-sm text-gray-400 mb-1">{i + 1}번</p>
              <p className="text-gray-100 text-sm leading-relaxed mb-2">{p.question}</p>
              <button
                onClick={() => toggleFill(i)}
                className="neon-btn px-3 py-1 rounded-md text-xs"
              >
                {revealedFill.has(i) ? "숨기기" : "정답 확인"}
              </button>
              {revealedFill.has(i) && (
                <p className="mt-2 text-xs">
                  <span className="text-gray-500">정답: </span>
                  <span className="text-gray-200 font-semibold">{p.answer}</span>
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
