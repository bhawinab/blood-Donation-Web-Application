import { useMemo } from "react";
import type { SearchResult } from "@/lib/local-rag";

interface PassageCardProps {
  chunk: SearchResult;
  index: number;
  query: string;
  showDocName: boolean;
}

function highlightBestSentence(content: string, query: string): React.ReactNode {
  const sentences = content.split(/(?<=[.!?])\s+/);
  if (sentences.length <= 1) return content;

  const queryWords = new Set(
    query.toLowerCase().split(/\s+/).filter((w) => w.length > 2)
  );

  let bestIdx = 0;
  let bestScore = 0;

  sentences.forEach((sentence, idx) => {
    const words = sentence.toLowerCase().split(/\s+/);
    const score = words.filter((w) => queryWords.has(w)).length;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  if (bestScore === 0) return content;

  return (
    <>
      {sentences.map((sentence, idx) => (
        <span
          key={idx}
          className={idx === bestIdx ? "bg-primary/15 rounded px-0.5" : ""}
        >
          {sentence}
          {idx < sentences.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}

export function PassageCard({ chunk, index, query, showDocName }: PassageCardProps) {
  const relevanceLabel = useMemo(() => {
    if (chunk.similarity > 0.8) return "Highly relevant";
    if (chunk.similarity > 0.7) return "Relevant";
    return "Possibly relevant";
  }, [chunk.similarity]);

  return (
    <div className="index-card">
      <div className="flex items-start justify-between mb-2">
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono-data">
            Passage {index + 1}
          </span>
          {showDocName && (
            <span className="text-[10px] text-primary/70 font-mono-data truncate max-w-[200px]">
              {chunk.document_filename}
            </span>
          )}
        </div>
        <span className="score-badge">{relevanceLabel}</span>
      </div>
      <p className="text-xs leading-relaxed text-foreground">
        {highlightBestSentence(chunk.content, query)}
      </p>
    </div>
  );
}
