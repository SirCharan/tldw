import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TLDW — Too Long, Didn't Watch",
  description: "Get AI-powered summaries of any YouTube video in seconds. Key takeaways, detailed summaries, and full transcripts.",
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "TLDW — Too Long, Didn't Watch",
    description: "AI-powered YouTube video summaries in seconds",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <div className="blob-bg" />
        <div className="blob-bg-2" />
        {children}
      </body>
    </html>
  );
}
