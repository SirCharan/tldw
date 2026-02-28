"use client";

import { useEffect, useRef, useState } from "react";

interface LoadingScreenProps {
  visible: boolean;
}

export default function LoadingScreen({ visible }: LoadingScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const insightsRef = useRef(0);
  const [insights, setInsights] = useState(0);
  const [clarity, setClarity] = useState("0.0%");
  const [status, setStatus] = useState("INITIALIZING");
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    if (!visible) {
      setFadeOut(true);
      const t = setTimeout(() => setFadeOut(false), 600);
      return () => clearTimeout(t);
    }
    setFadeOut(false);
    insightsRef.current = 0;
    setInsights(0);
    setStatus("EXTRACTING_SIGNAL");

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const inputs = [
      { speed: 0.02, amp: 40, offset: 0 },
      { speed: 0.03, amp: 30, offset: 100 },
      { speed: 0.015, amp: 50, offset: 200 },
      { speed: 0.04, amp: 20, offset: 50 },
      { speed: 0.025, amp: 35, offset: 150 },
    ];

    const pulses: { x: number; id: number }[] = [];

    function resize() {
      if (!canvas) return;
      canvas.width = canvas.parentElement?.clientWidth || 800;
      canvas.height = canvas.parentElement?.clientHeight || 400;
    }
    resize();
    window.addEventListener("resize", resize);

    const statuses = ["EXTRACTING_SIGNAL", "PARSING_TRANSCRIPT", "ANALYZING_CONTENT", "SYNTHESIZING_INSIGHTS", "GENERATING_SUMMARY"];
    let statusIdx = 0;
    const statusInterval = setInterval(() => {
      statusIdx = (statusIdx + 1) % statuses.length;
      setStatus(statuses[statusIdx]);
    }, 3000);

    function draw() {
      if (!ctx || !canvas) return;
      const w = canvas.width;
      const h = canvas.height;
      const cy = h / 2;
      const cx = w / 2;

      ctx.clearRect(0, 0, w, h);
      timeRef.current += 1;
      const time = timeRef.current;

      // Input waves (left side)
      ctx.lineWidth = 1;
      inputs.forEach((inp, i) => {
        ctx.beginPath();
        ctx.strokeStyle = `rgba(255,255,255,${0.3 + Math.sin(time * 0.05 + i) * 0.2})`;
        for (let x = 0; x < cx; x += 5) {
          const progress = x / cx;
          const merge = 1 - Math.pow(progress, 3);
          const wave = Math.sin(x * inp.speed + time * inp.speed + inp.offset) * inp.amp;
          const noise = (Math.random() - 0.5) * 30 * merge;
          const y = cy + (wave + noise) * merge + (i - 2) * 40 * merge;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      // Clean output line (right side)
      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#33ff77";
      ctx.moveTo(cx, cy);
      ctx.lineTo(w, cy);
      ctx.stroke();

      // Pulses
      if (Math.random() < 0.015) {
        insightsRef.current++;
        setInsights(insightsRef.current);
        setClarity(`${(90 + Math.random() * 10).toFixed(1)}%`);
        pulses.push({ x: cx, id: insightsRef.current });
      }

      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.x += 8;
        if (p.x > w) { pulses.splice(i, 1); continue; }

        ctx.beginPath();
        ctx.strokeStyle = "#33ff77";
        ctx.lineWidth = 2;
        const pw = 40;
        for (let px = p.x - pw; px < p.x + pw; px += 2) {
          if (px < cx || px > w) continue;
          const dist = (px - p.x) / (pw / 3);
          const yOff = -40 * Math.exp(-(dist * dist));
          if (px === p.x - pw) ctx.moveTo(px, cy);
          ctx.lineTo(px, cy + yOff);
        }
        ctx.stroke();

        ctx.fillStyle = "#33ff77";
        ctx.font = "10px Courier New";
        ctx.fillText(`INSIGHT_${p.id}`, p.x - 20, cy - 50);
      }

      // Center line + dot
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#444";
      ctx.lineWidth = 1;
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.strokeStyle = "#33ff77";
      ctx.lineWidth = 1;
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.stroke();

      animRef.current = requestAnimationFrame(draw);
    }

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
      clearInterval(statusInterval);
    };
  }, [visible]);

  if (!visible && !fadeOut) return null;

  return (
    <div className={`loading-overlay ${!visible ? "fade-out" : ""}`}>
      <div className="noise-overlay" />
      <div className="diagnostic-frame">
        <div className="meta-header">
          <span className="flex items-center gap-2">
            TLDW SIGNAL EXTRACTOR
            <span className="border border-white px-1.5 py-0.5 text-[9px]">V.1.0</span>
          </span>
          <span>[ {status} ]</span>
        </div>

        <div className="visual-stage">
          <canvas ref={canvasRef} className="block w-full h-full" style={{ filter: "drop-shadow(0 0 4px rgba(51,255,119,0.4))" }} />

          <div className="data-readout">
            <div className="data-row">
              <span className="data-label">SIGNAL_CLARITY</span>
              <span className="data-value">{clarity}</span>
            </div>
            <div className="data-row">
              <span className="data-label">STATUS</span>
              <span className="data-value">{status.slice(0, 12)}</span>
            </div>
          </div>

          <div className="insight-counter-box">
            <span className="counter-label">INSIGHTS_EXTRACTED</span>
            <span className="counter-value">{String(insights).padStart(4, "0")}</span>
          </div>
        </div>

        <div className="meta-footer">
          <span>[TLDW-001] ANALYSIS ENGINE</span>
          <span>PROCESSING VIDEO CONTENT</span>
        </div>
      </div>
    </div>
  );
}
