"use client";

interface HeaderProps {
  onTrendingToggle: () => void;
  trendingOpen: boolean;
}

export default function Header({ onTrendingToggle, trendingOpen }: HeaderProps) {
  return (
    <header className="text-center pt-6 pb-4 relative">
      <div className="flex items-center justify-center gap-2 mb-2">
        <svg width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="32" height="32" rx="8" fill="#2D3142"/>
          <path d="M12 8L24 16L12 24V8Z" fill="#87CEEB"/>
        </svg>
        <h1 className="font-quicksand font-bold text-3xl text-accent-dark tracking-tight">
          TL<span className="text-primary-blue-dark">DW</span>
        </h1>
      </div>
      <p className="text-sm text-light">Too Long, Didn&apos;t Watch — video summaries in seconds</p>

      <button
        onClick={onTrendingToggle}
        className={`absolute right-4 top-6 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-quicksand font-bold transition-all ${
          trendingOpen
            ? "bg-accent-dark text-white"
            : "bg-white text-accent-dark shadow-card hover:shadow-soft"
        }`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
          <polyline points="17 6 23 6 23 12" />
        </svg>
        Trending
      </button>
    </header>
  );
}
