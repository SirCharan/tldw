"use client";

import ReactMarkdown from "react-markdown";

interface DetailedSummaryProps {
  summary: string;
}

export default function DetailedSummary({ summary }: DetailedSummaryProps) {
  return (
    <div className="prose prose-sm max-w-none text-body [&_h2]:font-quicksand [&_h2]:text-accent-dark [&_h2]:text-base [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_p]:leading-relaxed [&_li]:text-sm [&_ul]:pl-5">
      <ReactMarkdown>{summary}</ReactMarkdown>
    </div>
  );
}
