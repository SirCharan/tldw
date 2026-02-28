"use client";

interface KeyTakeawaysProps {
  takeaways: Array<{ title: string; text: string }>;
}

export default function KeyTakeaways({ takeaways }: KeyTakeawaysProps) {
  return (
    <ul className="list-none p-0 m-0">
      {takeaways.map((item, i) => (
        <li key={i} className="summary-item flex gap-4 mb-6 relative">
          <div className="w-10 h-10 bg-[#F0F4F8] text-accent-dark rounded-full flex items-center justify-center font-quicksand font-bold flex-shrink-0 z-10 border-2 border-white shadow-sm text-sm">
            {String(i + 1).padStart(2, "0")}
          </div>
          <div className="pt-1">
            <span className="font-bold text-accent-dark block mb-1">{item.title}</span>
            <p className="text-sm text-body m-0">{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
