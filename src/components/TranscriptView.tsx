"use client";

import { useState } from "react";

interface TranscriptViewProps {
  transcript: string;
}

export default function TranscriptView({ transcript }: TranscriptViewProps) {
  const [expanded, setExpanded] = useState(false);
  const lines = transcript.split("\n");
  const preview = lines.slice(0, 20).join("\n");

  return (
    <div>
      <pre className="whitespace-pre-wrap text-sm text-body font-mulish leading-relaxed bg-gray-50 p-4 rounded-xl max-h-[400px] overflow-y-auto">
        {expanded ? transcript : preview}
        {!expanded && lines.length > 20 && "..."}
      </pre>
      {lines.length > 20 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2 text-sm font-semibold text-primary-blue-dark hover:underline"
        >
          {expanded ? "Show less" : `Show all ${lines.length} lines`}
        </button>
      )}
    </div>
  );
}
