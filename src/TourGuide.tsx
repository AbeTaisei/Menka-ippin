import { createContext, useContext, useEffect, useRef } from "react";
import { chapters, type Chapter } from "./TourChapter";

// 通常モードでは何も表示しない。展示ごとに案内を切り替えられる。
export const GuideContext = createContext(false);

function TouchIcon() {
  return <svg aria-hidden="true" viewBox="0 0 28 28" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 10a7 7 0 0 1 13-4M4 4l-1-1M10 1V0M1 8H0" />
    <path d="M11 24 4 16.5a2.1 2.1 0 0 1 3-3l2 1.8V7a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v3-1.5a2 2 0 0 1 4 0V15v-1a1.9 1.9 0 0 1 3.8 0v3.5c0 3-1.1 5.6-3.5 7.5h-9Z" fill="var(--hand,#fffcf3)" />
  </svg>;
}

export function GuideSwitch({ enabled, toggle, compact }: { enabled: boolean; toggle: () => void; compact?: boolean }) {
  return <button type="button" role="switch" aria-checked={enabled} aria-label="操作ガイド"
    className={"tour-switch" + (compact ? " compact" : "")} onClick={toggle}>
    <TouchIcon />{compact ? "案内" : "操作ガイド"}<span aria-hidden="true" />
  </button>;
}

export function ChapterSteps({ stage, current }: { stage: Chapter; current: number }) {
  return <span className="tour-steps" aria-label="この章の流れ">
    {chapters[stage].steps.map((step, i) =>
      <span key={step} aria-current={current === i ? "step" : undefined} data-done={i < current}>
        {i < current && <i aria-hidden="true">✓</i>}{step}
      </span>)}
  </span>;
}

// 操作する場所のすぐ上に出す。案内を読むための「次へ」は設けない。
export function ActionTip({ children, when = true, reveal = false }: { children: string; when?: boolean; reveal?: boolean }) {
  const show = useContext(GuideContext) && when;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!show || !reveal) return;
    // 操作の後にボタンが画面からはみ出した分だけ送る。入力中は位置を保つ。
    const frame = requestAnimationFrame(() => {
      const hint = ref.current;
      const target = hint?.nextElementSibling;
      if (!hint || !target || hint.closest("[inert]") || document.activeElement?.matches("input,textarea")) return;
      const overflow = target.getBoundingClientRect().bottom + 18 - window.innerHeight;
      const distance = Math.min(overflow, hint.getBoundingClientRect().top - 16);
      if (distance > 0) window.scrollBy({ top: distance, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [show, reveal]);

  if (!show) return null;
  return <div className="action-tip" ref={ref}>
    <span role="status" key={children}><TouchIcon />{children}</span>
  </div>;
}
