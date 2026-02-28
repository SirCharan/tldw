"use client";

import Image from "next/image";

interface VideoMetaProps {
  title: string;
  channel: string;
  thumbnailUrl: string;
  durationStr: string;
}

export default function VideoMeta({ title, channel, thumbnailUrl, durationStr }: VideoMetaProps) {
  return (
    <div className="flex gap-4 items-center p-4 bg-white rounded-xl4 shadow-card mb-6">
      <div className="relative w-[72px] h-[54px] rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
        <Image src={thumbnailUrl} alt={title} fill className="object-cover" sizes="72px" />
      </div>
      <div className="min-w-0">
        <h3 className="font-quicksand font-bold text-base text-accent-dark truncate">{title}</h3>
        <p className="text-sm text-light">
          {channel}{durationStr && ` • ${durationStr}`}
        </p>
      </div>
    </div>
  );
}
