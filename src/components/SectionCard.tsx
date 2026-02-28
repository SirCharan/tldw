"use client";

import ShareMenu from "./ShareMenu";

interface SectionCardProps {
  title: string;
  icon: React.ReactNode;
  content: string;
  videoTitle: string;
  videoId?: string;
  onToast: (msg: string) => void;
  children: React.ReactNode;
}

export default function SectionCard({
  title,
  icon,
  content,
  videoTitle,
  videoId,
  onToast,
  children,
}: SectionCardProps) {
  return (
    <div className="section-card">
      <div className="flex items-center gap-2 mb-4">
        {icon}
        <h2 className="font-quicksand font-bold text-lg text-accent-dark">{title}</h2>
      </div>
      {children}
      <ShareMenu
        content={content}
        title={videoTitle}
        sectionName={title}
        videoId={videoId}
        onToast={onToast}
      />
    </div>
  );
}
