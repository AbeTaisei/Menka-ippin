export const chapters = {
  lesson: {
    number: "第一章",
    title: "師匠との修行",
    summary: "お題を選んで、コツを学ぶ",
    prompt: ["初級の写真から、作ってみたい", "ラーメンを選びましょう。"],
    action: "お題を見る",
  },
  myBowl: {
    number: "第二章",
    title: "私の一杯",
    summary: "麺や具材を自分好みに変える",
    prompt: ["たまごラーメンの麺や具材を", "好きなものに変えてみましょう。"],
    action: "レシピを見る",
  },
  exhibitShare: {
    number: "第三章",
    title: "みんなに共有",
    summary: "家族の投稿にスタンプを送る",
    prompt: ["家族に見せたい一杯を選んで、", "スタンプを送ってみましょう。"],
    action: "一杯を選ぶ",
  },
} as const;

export type Chapter = keyof typeof chapters;
export const stages = Object.keys(chapters) as Chapter[];

const artwork = {
  lesson: <>
    <circle cx="48" cy="48" r="47" fill="#f9e6cc" stroke="none" />
    {/* 師匠のはちまきと作務衣 */}
    <path fill="#fffdf6" d="M28 32Q14 22 10 31l14 6q-11 0-12 13l16-10Z" />
    <path fill="#334e5a" d="M19 78q3-17 29-17t29 17q-29 21-58 0Z" />
    <path fill="#fffaf0" d="m34 64 14 12 14-12-7-4H41Z" />
    <path d="m30 66 19 17 17-16M38 65l10 9 10-9m-8 9-4 5" />
    <path fill="#ffdab1" d="M25 41c-9-2-8 13 1 13 2 9 11 15 22 15s20-6 22-15c9 0 10-15 1-13V31H25Z" />
    <path fill="#42332c" d="M25 45q-7-31 23-32 29 0 23 32l-6-10H31Z" />
    <path fill="#fffdf6" d="M23 27q25-8 50 0l-1 10q-24-7-48 0Z" />
    <circle fill="#c44e39" stroke="none" cx="48" cy="28" r="3.5" />
    <path d="m33 40 8 1m14 0 8-1m-29 9q3-6 7 0m14 0q4-6 7 0" strokeWidth="3" />
    <path d="M42 56q6 7 12 0" />
    <path d="M31 54h4m26 0h4" stroke="#ed9374" strokeWidth="4" />
    <path d="M77 16v9m-4.5-4.5h9" stroke="#b9782c" />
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

export function ChapterIcon({ stage }: { stage: Chapter }) {
  return <svg aria-hidden="true" className="chapter-icon" viewBox="0 0 96 96"
    fill="none" stroke="#482b21" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    {artwork[stage]}
  </svg>;
}
