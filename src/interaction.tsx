import { useLayoutEffect, useRef, useState, type RefObject } from "react";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const vibrationKey = "menka-touch-v1";
let enabled = false;
try {
  enabled = localStorage.getItem(vibrationKey) === "on";
} catch { /* Storage can be disabled. Keep the setting for this session. */ }

export function pulse(duration = 9) {
  if (enabled && !reduced()) navigator.vibrate?.(duration);
}

export function TouchOption() {
  const [active, setActive] = useState(enabled);
  if (typeof navigator.vibrate !== "function") return null;
  return <button type="button" className="touch-option" role="switch" aria-checked={active} onClick={() => {
    enabled = !active;
    setActive(enabled);
    try { localStorage.setItem(vibrationKey, enabled ? "on" : "off"); } catch { /* session only */ }
    pulse();
  }}>操作時に短く振動<span aria-hidden="true" /></button>;
}

type Page = { screen: string; tab: number; page: number; step: number; reviewing: boolean };
const ease = "cubic-bezier(.2,.8,.24,1)";

// Animate only the changed content. The navigation bar, keyboard and dialogs stay in place.
export function usePageMotion(phone: RefObject<HTMLDivElement | null>, current: Page) {
  const previous = useRef(current);
  const { screen, tab, page, step, reviewing } = current;
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = current;
    const root = phone.current;
    if (!root || root.inert || from === current || reduced()) return;
    const main = root.querySelector<HTMLElement>(":scope > main, :scope > .museum > main");
    if (!main?.animate) return;
    const tabSwitch = tab >= 0 && from.tab >= 0 && tab !== from.tab;
    const direction = tabSwitch ? tab - from.tab : page - from.page || step - from.step;
    const x = Math.sign(direction) * (tabSwitch ? 22 : 12);
    const animation = main.animate([
      { opacity: .55, translate: x + "px " + (x ? "0" : "5px") },
      { opacity: 1, translate: "0 0" },
    ], { duration: 190, easing: ease });
    return () => animation.cancel();
  }, [phone, screen, tab, page, step, reviewing]);
}

export function pullPage(phone: HTMLElement, distance: number) {
  if (reduced()) return;
  const target = phone.querySelector<HTMLElement>(":scope > main");
  if (target) target.style.translate = Math.round(Math.tanh(distance / 140) * 35) + "px 0";
}

export function releasePage(phone: HTMLElement) {
  const target = phone.querySelector<HTMLElement>(":scope > main");
  if (!target?.style.translate) return;
  const translate = target.style.translate;
  target.style.removeProperty("translate");
  if (!reduced()) target.animate?.([{ translate }, { translate: "0 0" }], { duration: 165, easing: ease });
}
