"use client";

interface UrlInputProps {
  url: string;
  onUrlChange: (url: string) => void;
  videoType: string;
  onVideoTypeChange: (type: string) => void;
  provider: string;
  onProviderChange: (provider: string) => void;
  onSubmit: () => void;
  loading: boolean;
}

const VIDEO_TYPES = ["General", "Podcast", "Educational", "How-To"];

export default function UrlInput({
  url,
  onUrlChange,
  videoType,
  onVideoTypeChange,
  provider,
  onProviderChange,
  onSubmit,
  loading,
}: UrlInputProps) {
  return (
    <div className="input-card bg-white rounded-xl3 p-6 shadow-soft text-center mb-10">
      <div className="mb-4">
        <h2 className="font-quicksand font-bold text-lg text-accent-dark">Paste a Link</h2>
        <p className="text-sm text-light mt-1">YouTube videos supported</p>
      </div>

      <div className="relative mb-4">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-blue-dark">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </div>
        <input
          type="text"
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder="https://youtube.com/watch?v=..."
          className="w-full py-4 px-5 pl-12 border-2 border-gray-100 rounded-xl2 font-mulish text-base text-accent-dark bg-gray-50 outline-none focus:border-primary-blue focus:bg-white transition-colors"
          onKeyDown={(e) => e.key === "Enter" && !loading && onSubmit()}
        />
      </div>

      <div className="flex gap-3 mb-4">
        <select
          value={videoType}
          onChange={(e) => onVideoTypeChange(e.target.value)}
          className="flex-1 py-2.5 px-4 border-2 border-gray-100 rounded-xl2 font-mulish text-sm text-accent-dark bg-gray-50 outline-none focus:border-primary-blue"
        >
          {VIDEO_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>

        <select
          value={provider}
          onChange={(e) => onProviderChange(e.target.value)}
          className="flex-1 py-2.5 px-4 border-2 border-gray-100 rounded-xl2 font-mulish text-sm text-accent-dark bg-gray-50 outline-none focus:border-primary-blue"
        >
          <option value="gemini">Gemini Flash</option>
          <option value="groq">Groq (Llama)</option>
        </select>
      </div>

      <button
        onClick={onSubmit}
        disabled={loading || !url.trim()}
        className="w-full py-4 px-8 bg-primary-blue text-white border-none rounded-xl2 font-quicksand font-bold text-base cursor-pointer shadow-[0_4px_15px_rgba(135,206,235,0.4)] hover:shadow-soft active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? "Summarizing..." : "Summarize Video"}
      </button>
    </div>
  );
}
