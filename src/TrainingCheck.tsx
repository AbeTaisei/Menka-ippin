import type { TrainingChallenge } from "./training";
import { factors, maximum, reasonsFor, type SelfCheck, type Assessment } from "./experience";

type Props = {
  dish: TrainingChallenge;
  value: SelfCheck;
  change: (fields: Partial<SelfCheck>) => void;
};

export function RecipeCheck({ dish, value, change }: Props) {
  const [, main, garnish] = dish.ingredients;
  return <div className="recipe-check">
    <label>スープ
      <select value={value.soup} onChange={event => change({ soup: event.target.value })}>
        <option value="">選んでください</option>
        {["醤油","塩","味噌","豚骨","トマト","ごま担々","カレー","その他"].map(soup =>
          <option key={soup} value={soup}>{soup}</option>)}
      </select>
    </label>
    <fieldset>
      <legend>使った具材 <small>タップで選択</small></legend>
      <div className="check-choices">
        <button type="button" aria-pressed={value.main} onClick={() => change({
          main: !value.main, finished: [], arrangement: false, appetizing: false, technique: undefined, before: "", after: "",
        })}>{main}</button>
        <button type="button" aria-pressed={value.garnish} onClick={() => change({ garnish: !value.garnish, finished: [], arrangement: false, appetizing: false, technique: undefined })}>{garnish}</button>
      </div>
    </fieldset>
  </div>;
}

export function MasterQuestion({ dish, selected, choose }: {
  dish: TrainingChallenge;
  selected?: number;
  choose: (index: number) => void;
}) {
  return <fieldset className="master-quiz">
    <legend>{dish.quiz.question}</legend>
    {dish.quiz.options.map((option, index) => <button key={option} type="button"
      aria-pressed={selected === index} onClick={() => choose(index)}>
      <span aria-hidden="true">{selected === index ? "✓" : index === 0 ? "A" : "B"}</span>{option}
    </button>)}
  </fieldset>;
}

export function TasteCheck({ dish, value, change }: Props) {
  const { tasting } = dish;
  const ready = value.main && value.garnish;
  const row = (field: "before" | "after", text: string) =>
    <div className="taste-row" role="group" aria-label={text}>
      <strong>{text}</strong>
      <div className="check-choices">
        {tasting.options.map(option => (
          <button key={option} type="button" aria-pressed={value[field] === option}
            disabled={field === "after" && !value.before}
            onClick={() => {
              const selected = value[field] === option ? "" : option;
              change(field === "before" ? { before: selected, after: selected ? value.after : "" } : { after: selected });
            }}>{option}</button>
        ))}
      </div>
    </div>;
  return <>
    <fieldset className="finish-check">
      <legend>できたことをチェック</legend>
      {!ready && <p>{dish.ingredients[1]}と{dish.ingredients[2]}がそろうと手順・盛り付け・師匠の一問が採点対象になります。</p>}
      {ready && <>
        {dish.steps.map((step, index) =>
          <label key={step}><input type="checkbox" checked={value.finished.includes(index)}
            onChange={event => change({ finished: event.target.checked
              ? [...value.finished, index] : value.finished.filter(item => item !== index) })} />{step}</label>)}
        <label><input type="checkbox" checked={value.arrangement} onChange={event => change({ arrangement: event.target.checked })}/>{dish.plating}</label>
        <label><input type="checkbox" checked={value.appetizing} onChange={event => change({ appetizing: event.target.checked })}/>彩りや余白が食欲をそそる</label>
      </>}
    </fieldset>
    {ready && <section className="quiz-box">
      <h2>師匠の一問</h2>
      <MasterQuestion dish={dish} selected={value.technique} choose={technique => change({ technique })} />
    </section>}
    {value.main && <section className="bite-test">
      <h2>食べ比べ <span>{tasting.question}</span></h2>
      {row("before", "最初")}
      <p><span aria-hidden="true">↓</span> {tasting.action}</p>
      {row("after", "もう一口")}
      <small>変化がなくても同じ点です。食べていないときは空欄でOK。</small>
    </section>}
  </>;
}

export function ScoreGuide({ dish }: { dish: TrainingChallenge }) {
  return <details className="score-help scoring-guide">
    <summary>配点と経験値のしくみ</summary>
    <p>{dish.soup}スープ25点、{dish.ingredients[1]}15点、{dish.ingredients[2]}5点。</p>
    <p>具材が両方そろうと、手順20点（工程数で等分）、盛り付け10点、師匠の一問10点。手順と盛り付けをすべて満たすと彩りと余白に5点。</p>
    <p>{dish.ingredients[1]}を使った食べ比べは、一口ごとに5点ずつです。</p>
    <p>このお題の最高点を更新した分 × {factors[dish.difficulty]} が経験値です。初挑戦は0点から計算し、写真や自由記入の長さは評価しません。</p>
  </details>;
}

export function ScoreReasons({ dish, result, retry }: {
  dish: TrainingChallenge;
  result: Assessment;
  retry?: (step: number) => void;
}) {
  const { check } = result;
  const ready = check.main && check.garnish;
  const destinations = {
    スープ: 0, 具材: 1, 手順: ready ? 2 : null,
    盛り付け: ready && (!check.arrangement || !check.appetizing) ? 1 : null,
    師匠の一問: ready ? 3 : null, 食べ比べ: null,
  };
  const reasons = reasonsFor(dish, result.check);
  return <section className="scoring-reasons">
    <h2>採点の理由</h2>
    <p>{result.check.board ? "丼の配置と選んだ内容" : "自分で入力した内容"}で採点。写真は解析しません。</p>
    <dl>{(Object.keys(maximum) as Array<keyof typeof maximum>).map(category => {
      const earned = result.points[category];
      const total = maximum[category];
      const omitted = result.check.board && category === "食べ比べ";
      const step = destinations[category];
      const missed = !omitted && earned < total;
      return <div key={category} data-missed={missed}>
        <dt>{category}<b>{omitted ? "対象外" : earned + " / " + total + "点"}</b>
          {!omitted && <span className="point-meter" aria-hidden="true"><i style={{ width: earned / total * 100 + "%" }} /></span>}
          {missed && retry && step !== null && <button type="button" className="fix-link"
            aria-label={category + "を直す"} onClick={() => retry(step)}>直す ›</button>}
        </dt>
        <dd>{reasons[category]}</dd>
      </div>;
    })}</dl>
  </section>;
}

export function Breakdown({ result }: { result: Assessment }) {
  return <dl className="score-parts">
    {Object.entries(result.points).map(([title, points]) =>
      <div key={title}><dt>{title}</dt><dd>{points}点</dd></div>)}
  </dl>;
}