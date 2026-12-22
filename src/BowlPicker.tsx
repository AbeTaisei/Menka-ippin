import { useRef, useState, type ChangeEvent } from "react";
import { readPhoto } from "./PhotoLesson";
import { ActionTip } from "./TourGuide";
import { lessonIdea, trialIdeas, type MenuBowl, type TrialIdea, type trainingRecipe } from "./workshop";
import type { TrainingChallenge } from "./training";
import { supremeRows } from "./RecipeFields";
import "./bowlPicker.css";
type PickerProps = {
  menu: MenuBowl[];
  choose: (item: MenuBowl) => void;
  upload: (image: string) => void;
};

export function BowlPicker({ menu, choose, upload }: PickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    setBusy(true);
    setError("");
    try {
      const photo = await readPhoto(file);
      if (input.current) upload(photo.image);
    } catch {
      setError("写真を読み込めませんでした。別の写真を選んでください。");
    } finally {
      setBusy(false);
    }
  };

  const pickPhoto = <>
    <input type="file" hidden ref={input} accept="image/*" aria-label="自分のラーメンの写真" onChange={read} />
    <button type="button" className="outline-button pick-photo" disabled={busy} onClick={() => input.current?.click()}>
      <svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m4 18 5-5 3 3 5-6 4 5"/>
      </svg>
      {busy ? "読み込み中…" : "撮影・自分の写真を選ぶ"}
    </button>
    {error && <p role="alert">{error}</p>}
  </>;
  return <main className="bowl-picker">
    <p className="workshop-later">今日のお昼ごはん</p>
    <h1>作った一杯を残そう</h1>
    <ActionTip>見本の写真をタップしてみよう</ActionTip>
    <div className="bowl-menu">
      {menu.map(item => <button type="button" key={item.id} disabled={busy} onClick={() => choose(item)}>
        <img src={item.image} alt="" />
        <strong>{item.title}</strong>
        <span>{item.reason}</span>
      </button>)}
    </div>
    {pickPhoto}
  </main>;
}

type Recipe = ReturnType<typeof trainingRecipe>;

type TrialPlanProps = {
  base: Recipe;
  lessons: TrainingChallenge[];
  ownPhoto: boolean;
  name: (title: string) => void;
  tryIdea: (idea?: TrialIdea) => void;
  reselect: () => void;
  decide: () => void;
};

export function TrialPlan({ base, lessons, ownPhoto, name, tryIdea, reselect, decide }: TrialPlanProps) {
  const [source, setSource] = useState(lessons[0].id);
  const lesson = lessons.find(item => item.id === source) ?? lessons[0];
  const technique = lessonIdea(base, lesson.id);
  const choices = trialIdeas(base).filter(item => item.value !== technique.value);
  const named = !!base.title.trim();
  return <main className="trial-plan">
    <ActionTip when={!named}>まずは一杯に名前をつけよう</ActionTip>
    <div className="base-recipe">
      <img src={base.image} alt="" />
      {ownPhoto ? <label className="field-label">土台の一杯の名前
        <input required value={base.title} onChange={e => name(e.target.value)} placeholder="例：自家製しょうゆ麺" />
      </label> : <div>
        <small>{base.id === "mix" ? "自分で選んだ材料" : "選んだ一杯"}</small><strong>{base.title}</strong>
        <span>{(base.id === "mix" ? [base.chashu, base.ingredients] : [base.soup, base.noodle]).filter(value => value && value !== "なし").join("・")}</span>
      </div>}
    </div>
    <button className="primary-button keep-best" disabled={!named} onClick={decide}>このまま「私の一杯」にする</button>
    <h1>もう少し工夫するなら</h1>
    <section className="technique-card">
      <div>
        <img alt="" src={"images/masters/" + lesson.master + ".jpg"} />
        {lessons.length > 1 ? <label>修行で学んだ技
          <select value={lesson.id} aria-label="技を選ぶ" onChange={event => setSource(event.target.value)}>
            {lessons.map(item => <option key={item.id} value={item.id}>{item.shortTitle}のコツ</option>)}
          </select>
        </label> : <span>「{lesson.shortTitle}」の修行をヒントに</span>}
      </div>
      <button type="button" disabled={!named} onClick={() => tryIdea(technique)}>
        {technique.preview && <img src={technique.preview} alt="" />}
        <span><strong>{technique.goal}</strong>{technique.label}</span><b aria-hidden="true">›</b>
      </button>
    </section>
    <div className="workshop-ideas">
      {choices.map(idea => <button type="button" key={idea.field} disabled={!named} onClick={() => tryIdea(idea)}>
        {idea.preview && <img src={idea.preview} alt="" />}
        <strong>{idea.goal}</strong><span>{idea.label} ›</span>
      </button>)}
    </div>
    <button type="button" className="outline-button" disabled={!named} onClick={() => tryIdea()}>{base.id === "mix" ? "ほかの工夫を自分で試す" : "自分でレシピを組み立てる"}</button>
    <button type="button" className="pick-lesson" onClick={reselect}>{base.id === "mix" ? "材料を選び直す" : "一杯を選び直す"}</button>
  </main>;
}

// 共有前と投稿で同じ材料・仕上げを表示する。試作メモや比較中のレシピは含めない。
export function SignatureRecipe({ cup, label = "レシピを見る" }: { cup: Recipe; label?: string }) {
  const recipe = supremeRows.filter(([field]) =>
    field !== "commitment" && cup[field].trim() && !["なし", "まだ決めていない"].includes(cup[field].trim()));
  if (!recipe.length) return null;
  return <details className="tour-ingredients">
    <summary>{label}</summary>
    <dl className="supreme-composition">{recipe.map(([field, title]) =>
      <div key={field}><dt>{title}</dt><dd>{cup[field]}</dd></div>)}</dl>
  </details>;
}

type SignatureProps = {
  cup: Recipe;
  caption: string;
  reasons: string[];
  count: number;
  edit: (patch: { title?: string; commitment?: string }) => void;
  confirm: () => void;
  revise: () => void;
  normal?: boolean;
};

export function SignatureBowl({ cup, caption, reasons, count, edit, confirm, revise, normal }: SignatureProps) {
  const named = !!cup.title.trim();
  const ready = named && !!cup.commitment.trim();
  return <main className="signature-bowl">
    <p className="workshop-later">{count > 1 ? count + "杯を比べて選んだ一杯" : "今の私にとって、一番の味"}</p>
    {cup.image && <figure>
      <img src={cup.image} alt={cup.title} />
      <figcaption>{caption}</figcaption>
    </figure>}
    <label className="field-label">一杯の名前
      <input required value={cup.title} onChange={e => edit({ title: e.target.value })} placeholder="自分だけの名前をつけよう" />
    </label>
    <section>
      <h1><label htmlFor="why-best">あなたにとって一番の理由は？</label></h1>
      <div className="signature-reasons">
        {reasons.map(reason => <button type="button" key={reason} aria-pressed={cup.commitment === reason}
          onClick={() => edit({ commitment: reason })}>{reason}</button>)}
      </div>
      <input id="why-best" required value={cup.commitment} onChange={e => edit({ commitment: e.target.value })}
        placeholder="自分の言葉でも書けます" />
    </section>
    <div className="signature-options">
      <SignatureRecipe cup={cup} />
      <button type="button" className="pick-lesson" onClick={revise}>{count > 1 ? "もう一度比べる" : "選び直す"}</button>
    </div>
    <ActionTip when={ready && !normal} reveal>こだわりを添えて家族に見せよう</ActionTip>
    <button type="button" className="primary-button" disabled={!ready} onClick={confirm}>
      {!named ? "名前を入力してください" : ready ? "「私の一杯」に決める →" : "理由を選ぶか入力してください"}
    </button>
  </main>;
}
