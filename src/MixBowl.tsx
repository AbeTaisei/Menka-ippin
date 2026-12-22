import { useContext, useState } from "react";
import { GuideContext } from "./TourGuide";
import { bowlSketch, soups, noodles, garnishes } from "./bowlSketch";
import { emptyMix, mixRecipe, type Mix } from "./workshop";
import "./mixBowl.css";

type Props = {
  mix: Mix;
  change: (mix: Mix) => void;
  start: (recipe: ReturnType<typeof mixRecipe> & { image: string }) => void;
};

export function MixBowl({ mix, change, start }: Props) {
  const tips = useContext(GuideContext);
  const [writing, setWriting] = useState(!!mix.extra);
  const recipe = mixRecipe(mix);
  const image = bowlSketch(recipe);
  const ready = !!mix.soup && !!mix.noodle;
  const selected = [recipe.chashu, recipe.ingredients].filter(item => item !== "なし").join("・");
  const hint = !mix.soup ? "スープを選ぼう" : !mix.noodle ? "麺の太さを選ぼう" :
    !selected ? "好きな具をのせよう" : "次は修行の技を試そう";
  const toggle = (item: string) => change({ ...mix, toppings: mix.toppings.includes(item)
    ? mix.toppings.filter(t => t !== item) : [...mix.toppings, item] });

  return <section className="mix-bowl">
    <div className="mix-preview">
      <img src={image} alt="選んだ材料のイメージ" />
      <div aria-live="polite">
        <h1>{recipe.title || "どんな一杯にする？"}</h1>
        {selected && <span>{selected}</span>}
        {tips && <strong>{hint}</strong>}
      </div>
    </div>
    <fieldset>
      <legend>スープ</legend>
      <div className="mix-options broths">
        {[...soups].map(([item, color]) => <button key={item} aria-pressed={mix.soup === item}
          onClick={() => change({ ...mix, soup: item })}><i style={{ backgroundColor: color }} />{item}</button>)}
      </div>
    </fieldset>
    <fieldset>
      <legend>麺</legend>
      <div className="mix-options">
        {[...noodles.keys()].map(item => <button key={item} aria-pressed={mix.noodle === item}
          onClick={() => change({ ...mix, noodle: item })}>{item}</button>)}
      </div>
    </fieldset>
    <fieldset>
      <legend>具材 <small>いくつでも</small></legend>
      <div className="mix-options">
        {garnishes.map(item => <button key={item} aria-label={item} aria-pressed={mix.toppings.includes(item)}
          onClick={() => toggle(item)}>{item === "チャーシュー" ? "焼豚" : item}</button>)}
      </div>
      {writing && <><input aria-label="ほかの具材" placeholder="例：きくらげ、メンマ" value={mix.extra}
        onChange={e => change({ ...mix, extra: e.target.value })} /><small>書き足した具材はレシピに残ります。</small></>}
    </fieldset>
    <div className="mix-more">
      <button aria-expanded={writing} onClick={() => setWriting(!writing)}>{writing ? "入力欄を閉じる" : "＋ ほかの具材を書く"}</button>
      <button disabled={!mix.soup && !mix.noodle && !selected && !mix.extra} onClick={() => change(emptyMix)}>選び直す</button>
    </div>
    <button className="primary-button" disabled={!ready} onClick={() => start({ ...recipe, image })}>
      {ready ? "この組み合わせで試作する →" : mix.soup ? "麺を選んでください" : "スープを選んでください"}
    </button>
  </section>;
}
