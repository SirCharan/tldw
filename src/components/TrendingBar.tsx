"use client";

import Image from "next/image";

export interface TrendingItem {
  videoId: string;
  videoUrl: string;
  title: string;
  channel: string;
  thumbnailUrl: string;
  durationStr: string;
  shortSummary: string;
  detailedSummary: string;
  keyTakeaways: Array<{ title: string; text: string }>;
  transcript: string;
  requestCount: number;
}

interface TrendingBarProps {
  open: boolean;
  items: TrendingItem[];
  loading: boolean;
  onSelect: (item: TrendingItem) => void;
}

export default function TrendingBar({ open, items, loading, onSelect }: TrendingBarProps) {
  return (
    <div className={`trending-panel ${open ? "open" : ""}`}>
      <div className="max-w-2xl mx-auto px-6 pb-6">
        <h3 className="font-quicksand font-bold text-lg text-accent-dark mb-4 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#87CEEB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
          </svg>
          Most Requested Videos
        </h3>

        {loading && (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-3 border-primary-blue border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && items.length === 0 && (
          <p className="text-center text-light text-sm py-6">No trending videos yet. Be the first!</p>
        )}

        <div className="grid gap-3">
          {items.map((item) => (
            <button
              key={item.videoId}
              onClick={() => onSelect(item)}
              className="flex items-center gap-4 p-3 bg-white rounded-xl shadow-card hover:shadow-soft transition-all text-left w-full group"
            >
              <div className="relative w-16 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                <Image
                  src={item.thumbnailUrl}
                  alt={item.title}
                  fill
                  className="object-cover"
                  sizes="64px"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-quicksand font-bold text-sm text-accent-dark truncate group-hover:text-primary-blue-dark transition-colors">
                  {item.title}
                </h4>
                <p className="text-xs text-light truncate">
                  {item.channel} {item.durationStr && `• ${item.durationStr}`}
                </p>
              </div>
              <div className="flex-shrink-0 bg-primary-blue bg-opacity-20 text-primary-blue-dark text-xs font-bold px-2 py-1 rounded-full">
                {item.requestCount}x
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
