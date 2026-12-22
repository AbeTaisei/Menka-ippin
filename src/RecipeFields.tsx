import { useState } from "react";
import { ActionTip } from "./TourGuide";
import type { TrialIdea } from "./workshop";

export const supremeRows = [
  ["soup", "スープ"],
  ["noodle", "麺"],
  ["chashu", "チャーシュー"],
  ["ingredients", "具材"],
  ["condiments", "薬味"],
  ["aromaticOil", "香味油・調味料"],
  ["finish", "仕上げ"],
  ["commitment", "自分なりのこだわり"],
] as const;

type Field = typeof supremeRows[number][0];
type Recipe = Record<Field, string>;

const options: Partial<Record<Field, string[]>> = {
  soup: ["塩", "醤油", "味噌", "豚骨", "魚介", "鶏白湯", "その他", "まだ決めていない"],
  noodle: ["極細麺", "細麺", "中太麺", "太麺", "縮れ麺", "その他", "まだ決めていない"],
  chashu: ["豚バラ", "豚肩ロース", "鶏チャーシュー", "なし", "その他"],
  ingredients: ["卵", "メンマ", "ねぎ", "もやし", "コーン", "のり", "焼き鳥", "半熟卵", "焼きのり1枚", "なし"],
  condiments: ["ねぎ", "しょうが", "にんにく", "ゆず", "なし"],
  aromaticOil: ["なし", "ごま油をひとたらし", "鶏油", "ラー油", "その他"],
  finish: ["白ごま", "黒こしょう", "すだち", "なし", "その他"],
};

const shortNames: Partial<Record<Field, string>> = { commitment: "こだわり", aromaticOil: "香味油など" };

type Props = {
  recipe: Recipe;
  original: Recipe;
  prototype: boolean;
  edit: (field: Field, value: string) => void;
  suggestChange?: boolean;
  ideas: TrialIdea[];
  initialField?: Field;
};

export function RecipeFields({ recipe, original, prototype, edit, suggestChange, ideas, initialField }: Props) {
  const [active, setActive] = useState<Field>(initialField ?? (prototype ? "noodle" : "soup"));
  const [showAll, setShowAll] = useState(!initialField);
  const idea = ideas.find(item => item.field === active);
  const choices = options[active];
  const candidates = idea && choices && !choices.includes(idea.value) ? [idea.value, ...choices] : choices;
  const title = supremeRows.find(([key]) => key === active)![1];
  const changes = supremeRows.filter(([field]) => original[field] !== recipe[field]);
  const multi = active === "ingredients";
  const values = (recipe[active] ?? "").split("・");
  const choose = (item: string) => {
    if (!multi || item === "なし") {
      edit(active, item);
      return;
    }
    const items = new Set(values.filter(value => value && value !== "なし"));
    if (items.has(item)) items.delete(item);
    else items.add(item);
    edit(active, [...items].join("・"));
  };

  return <section className="recipe-fields">
    <div className="recipe-change-count">
      {initialField ? <button type="button" className="workshop-expand" aria-expanded={showAll}
        onClick={() => setShowAll(!showAll)}>{showAll ? "材料の一覧を閉じる ▴" : "ほかの材料も変える ▾"}</button>
        : <h2>どこを変える？</h2>}
      <span role="status">{changes.length ? changes.length + "項目を変更" : "項目をタップ"}</span>
    </div>
    {showAll && <div className="recipe-tabs" role="group" aria-label="レシピの項目">
      {supremeRows.map(([field, label]) => <button type="button" key={field} onClick={() => setActive(field)}
        aria-pressed={active === field} data-changed={recipe[field] !== original[field]}
        aria-label={label + "を編集　" + (recipe[field] || "未設定")}>
        <strong>{shortNames[field] || label}</strong>
        <span>{recipe[field] || "未設定"}</span>
      </button>)}
    </div>}
    <div className="recipe-controls" key={active}>
      <div className="recipe-field-name">
        <label htmlFor="part-value">{title}{multi && <small> 複数選択可</small>}</label>
        <button type="button" disabled={recipe[active] === original[active]}
          aria-label={title + "を元に戻す"} onClick={() => edit(active, original[active])}>元に戻す</button>
      </div>
      <ActionTip when={!!suggestChange && !candidates}>こだわりをひとこと入力</ActionTip>
      <div className="recipe-entry">
        <input id="part-value" value={recipe[active] ?? ""} onChange={event => edit(active, event.target.value)}
          placeholder={active === "commitment" ? "例：最後までさっぱり食べられること" : "自由に入力"} />
        <ActionTip when={!!suggestChange && !!candidates}>{active === "noodle" ? "例えば「太麺」" : "候補をタップ"}</ActionTip>
      </div>
      {candidates && <div className="recipe-choices" role="group" aria-label={title + "の候補"}>
        {candidates.map(item => <button type="button" key={item} onClick={() => choose(item)}
          data-example={suggestChange && active === "noodle" && item === "太麺" || undefined}
          aria-pressed={multi ? values.includes(item) : recipe[active] === item}>{item}</button>)}
      </div>}
    </div>
  </section>;
}
