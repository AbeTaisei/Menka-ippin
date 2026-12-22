import type { MasterId } from "./training";

export const chapters = {
  daily: {
    number: "第一章",
    title: "ラーメンを作る",
    summary: "昼の一杯を写真で記録",
    steps: ["写真", "ひと言", "記録"],
    prompt: <><span>お昼に作ったラーメン。</span><span>写真にひと言、工夫を添えてみよう。</span></>,
    action: "写真を選ぶ",
  },
  lesson: {
    number: "第二章",
    title: "師匠との修行",
    summary: "お題に挑戦し、技を磨く",
    steps: ["お題", "提出", "再挑戦"],
    prompt: "盛り付けを工夫すると、同じ一杯がどう変わる？",
    action: "お題を見る",
  },
  myBowl: {
    number: "第三章",
    title: "私の一杯",
    summary: "今の自分にとって一番の味",
    steps: ["選ぶ", "工夫", "決定"],
    prompt: <><span>いつもの味、修行でできた一杯、</span><span>新しく作る一杯。</span><span>今のあなたの一番は？</span></>,
    action: "私の一杯を選ぶ",
  },
  exhibitShare: {
    number: "第四章",
    title: "みんなに共有",
    summary: "写真で親子の会話が始まる",
    steps: ["共有", "投稿", "感想"],
    prompt: <><span>この一杯に込めたこだわりを</span><span>家族に伝えよう。</span></>,
    action: "共有内容を確認する",
  },
} as const;

export type Chapter = keyof typeof chapters;
export const stages = Object.keys(chapters) as Chapter[];

const artwork = {
  daily: <>
    <circle cx="48" cy="48" r="47" fill="#f9e8bd" stroke="none" />
    <path d="M15 37q0-6 6-6h12l6-9h18l6 9h12q6 0 6 6v29q0 7-7 7H22q-7 0-7-7Z" fill="#fffaf0" />
    <circle cx="48" cy="51" r="18" fill="#b83e38" />
    <circle cx="48" cy="51" r="12" fill="#f8df99" />
    <path d="M38 50h20q-2 9-10 9t-10-9Z" fill="#fffaf0" strokeWidth="2" />
    <path d="M43 47q-3-3 0-5m6 5q-3-3 0-5m6 5q-3-3 0-5" strokeWidth="2" />
    <circle cx="71" cy="39" r="3" fill="#498577" stroke="none" />
  </>,
  myBowl: <>
    <circle cx="48" cy="48" r="47" fill="#f9e4df" stroke="none" />
    {/* 湯気、箸、海苔と味玉 */}
    <path d="M35 29c-7-7 6-8 0-15m11 13c-6-6 5-7 1-14" stroke="#a76648" strokeWidth="3" />
    <path d="m49 50 26-33m-18 35 26-27" stroke="#743f2a" strokeWidth="3.5" />
    <path fill="#fffaf1" d="M36 71h24v8q-12 5-24 0Z" />
    <path fill="#b63933" d="M13 48q5 28 35 28t35-28Z" />
    <path stroke="#ffe4b5" d="M19 58q29 10 58 0" />
    <ellipse cx="48" cy="48" rx="35" ry="10" fill="#fffcf3" />
    <path fill="#435944" d="m25 48-7-16 12-5 7 16Z" />
    <path d="M32 47q14-18 27-4m-24 8q14-17 26-3m-20 4q8-10 17-2" stroke="#d59328" strokeWidth="3.6" />
    <ellipse cx="64" cy="43" rx="12" ry="10" transform="rotate(-30 64 43)" fill="#fffdf6" />
    <circle cx="65" cy="44" r="5.5" fill="#ee992b" stroke="none" />
    <path d="m24 48 4-2m1 6 2-3m-7 3h-2" stroke="#759247" strokeWidth="3" />
  </>,
  exhibitShare: <>
    <circle cx="48" cy="48" r="47" fill="#e1eddd" stroke="none" />
    {/* スタンプを交わす二つの吹き出し */}
    <path fill="#78a391" d="M42 42h23q17 0 17 16 0 10-10 14l2 9-14-8H47q-15 0-15-15Z" />
    <path fill="#fffef8" d="M14 39q0-21 26-21t26 21q0 21-26 21l-6-1-14 8 3-12q-9-6-9-16Z" />
    <path d="M40 51C16 36 33 24 40 34c7-10 24 2 0 17Z" fill="#c44443" stroke="#8c2833" strokeWidth="1.8" />
    <g fill="#fffdf7" stroke="none">
      <circle cx="52" cy="64" r="2.5" /><circle cx="61" cy="63" r="2.5" /><circle cx="70" cy="62" r="2.5" />
    </g>
    <path d="m69 24 4-7m1 13 7-3" stroke="#ad6b23" strokeWidth="3" />
  </>,
};

export function ChapterIcon({ stage, master = "gen" }: { stage: Chapter; master?: MasterId }) {
  if (stage === "lesson") return <img className="chapter-icon mentor-mark" src={`images/masters/${master}.jpg`} alt="" />;
  return <svg aria-hidden="true" className="chapter-icon" viewBox="0 0 96 96"
    fill="none" stroke="#482b21" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    {artwork[stage]}
  </svg>;
}
