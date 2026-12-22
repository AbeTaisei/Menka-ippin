import { BowlPicker } from "./BowlPicker";
import { ActionTip } from "./TourGuide";
import { bowlMenu, type MenuBowl } from "./workshop";
import "./dailyRecord.css";

export type DailyEntry = {
  image: string;
  title: string;
  memo: string;
  sample?: MenuBowl;
  saved: boolean;
  shared: boolean;
};

type Props = {
  entry: DailyEntry | null;
  change: (entry: DailyEntry | null) => void;
  share: (entry: DailyEntry) => void;
  next: () => void;
};

const notes: Record<string, string> = {
  "menu-corn": "甘いコーンをたっぷりのせたよ",
  "menu-lemon": "仕上げにレモンをひと絞り",
  "menu-chashu": "今日はお肉を厚めに切ってみた",
  "menu-tantan": "ラー油を少しずつ足してみた",
};

export function DailyRecord({ entry, change, share, next }: Props) {
  if (!entry) return <BowlPicker menu={bowlMenu("", [])}
    choose={sample => change({ sample, title: sample.title, image: sample.image, memo: "", saved: false, shared: false })}
    upload={image => change({ title: "", image, memo: "", saved: false, shared: false })}
  />;
  const named = !!entry.title.trim();
  const suggestion = entry.sample && notes[entry.sample.id];
  return <main className="daily-record">
    <h1>{entry.saved ? "昼の一杯を記録しました" : "今日の一杯"}</h1>
    <figure>
      <img src={entry.image} alt={entry.title || "選んだ写真"} />
      {entry.saved && <figcaption>✓ 記録済み</figcaption>}
    </figure>
    {entry.saved ? <>
      <article><h2>{entry.title}</h2>{entry.memo && <p>{entry.memo}</p>}</article>
      <button className="outline-button" disabled={entry.shared} onClick={() => share(entry)}>
        {entry.shared ? "✓ 家族に共有しました" : "この記録を家族に共有する"}
      </button>
      <p className="photo-note">デモ中の共有は、この画面内だけです。</p>
      <ActionTip>次は、盛り付けのコツを学ぼう</ActionTip>
      <button className="primary-button" onClick={next}>師匠との修行へ →</button>
      {!entry.shared && <button className="pick-lesson" onClick={() => change({ ...entry, saved: false })}>記録を編集する</button>}
    </> : <>
      <label className="field-label">一杯の名前
        <input required placeholder="例：お昼の味噌ラーメン" value={entry.title}
          onChange={event => change({ ...entry, title: event.target.value })} />
      </label>
      <label className="field-label">工夫やエピソード <small>任意</small>
        <input placeholder="作ってみてどうだった？" value={entry.memo}
          onChange={event => change({ ...entry, memo: event.target.value })} />
      </label>
      {suggestion && <button className="daily-note" aria-pressed={entry.memo === suggestion}
        onClick={() => change({ ...entry, memo: entry.memo === suggestion ? "" : suggestion })}>
        {entry.memo === suggestion ? "✓ " : "＋ "}{suggestion}
      </button>}
      <ActionTip when={named} reveal>写真と名前だけでも記録できます</ActionTip>
      <button className="primary-button" disabled={!named}
        onClick={() => change({ ...entry, title: entry.title.trim(), memo: entry.memo.trim(), saved: true })}>
        {named ? "この一杯を記録する" : "名前を入力してください"}
      </button>
      <button className="pick-lesson" onClick={() => change(null)}>写真を選び直す</button>
    </>}
  </main>;
}
