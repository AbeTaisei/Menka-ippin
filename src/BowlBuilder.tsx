import { useContext, useEffect, useRef, useState, type PointerEvent } from "react";
import { ActionTip, GuideContext } from "./TourGuide";
import { placementGoal, zones, type Board, type Topping, type Zone } from "./experience";
import type { TrainingChallenge } from "./training";
import { pulse } from "./interaction";
import { MasterQuestion } from "./TrainingCheck";

const soups: Record<string, string> = {
  塩: "salt", 醤油: "soy", 味噌: "miso", トマト: "tomato", ごま担々: "tantan", カレー: "curry",
};
const ingredients: Record<string, string> = {
  すだち: "sudachi", ねぎ: "negi", 刻みねぎ: "negi", ごま油: "sesame", 焼き鳥: "yakitori",
  焼きのり: "nori", ゆでもやし: "sprouts", コーン: "corn", 半熟卵: "egg", バター: "butter",
  肉味噌: "miso", ミニトマト: "tomato", 粉チーズ: "cheese", 蒸し鶏: "chicken", レモン: "lemon",
  しいたけ: "shiitake", 長ねぎ: "negi", チャーシュー: "chashu", 季節の野菜: "vegetables",
  きくらげ: "mushroom", 香味油: "aroma", 香味野菜: "negi", 青梗菜: "bokchoy",
  ラー油: "chili", 殻付き海老: "shrimp", 香菜: "cilantro", かぼちゃ: "pumpkin", なす: "eggplant",
};
const centers: Record<Zone, [number, number]> = {
  奥: [50, 26], 左: [26, 50], 中央: [50, 50], 右: [74, 50], 手前: [50, 74],
};
export const soupPath = (name: string) => "images/first/" + soups[name] + ".jpg";
const toppingPath = (name: string) => "images/toppings/" + ingredients[name] + ".png";
const stages = ["スープ", "盛り付け", "手順", "一問・提出"];

function choices(dish: TrainingChallenge) {
  const [, main, garnish] = dish.ingredients;
  const extra = ["半熟卵", "コーン", "焼きのり", "バター"].filter(item => item !== main && item !== garnish);
  const tray = [main, garnish, extra[0], extra[1]].sort((a, b) => a.localeCompare(b, "ja"));
  const menu = Array.from(new Set([dish.soup, "醤油", "塩", "味噌"])).slice(0, 3).sort();
  return { tray, menu };
}

// Use the same positions for the interactive ingredients and the shared image.
function layout(dish: TrainingChallenge, toppings: Topping[]) {
  return toppings.map(({ name, zone }) => {
    const [x, y] = centers[zone];
    const side = name === dish.ingredients[2];
    return { name, x, y, size: side ? 24 : 39, layer: side ? 2 : 1 };
  }).sort((a, b) => a.layer - b.layer);
}

function LiveBowl({ dish, board, moving }: { dish: TrainingChallenge; board: Board; moving?: string }) {
  return <div className="live-bowl" aria-hidden="true">
    <img className="working-bowl" src={soupPath(board.soup)} alt="" draggable={false} />
    {layout(dish, board.toppings).map(({ name, x, y, size, layer }) =>
      <img className="live-ingredient" data-moving={moving === name} draggable={false} alt="" key={name}
        src={toppingPath(name)} style={{ left: x + "%", top: y + "%", width: size + "%", zIndex: layer }} />)}
  </div>;
}

// 提出用の写真は必要なときだけ合成する。
async function drawBowl(canvas: HTMLCanvasElement, soup: string, toppings: Topping[], dish: TrainingChallenge) {
  const items = layout(dish, toppings);
  const paths = [soupPath(soup), ...items.map(item => toppingPath(item.name))];
  const pictures = await Promise.all(paths.map(async path => {
    const image = new Image();
    image.src = path;
    await image.decode();
    return image;
  }));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("canvas");
  const size = canvas.width;
  ctx.drawImage(pictures[0], 0, 0, size, size);
  items.forEach(({ x, y, size: percent }, index) => {
    const span = size * percent / 100;
    ctx.drawImage(pictures[index + 1], x * size / 100 - span / 2, y * size / 100 - span / 2, span, span);
  });
}

function Placing({ dish, board, update, undo }: {
  dish: TrainingChallenge;
  board: Board;
  update: (toppings: Topping[]) => void;
  undo?: () => void;
}) {
  const [picked, setPicked] = useState("");
  const [drag, setDrag] = useState<{ name: string; x: number; y: number; zone?: Zone }>();
  const gesture = useRef<{ x: number; y: number; id: number; rect: DOMRect } | undefined>(undefined);
  const [landing, setLanding] = useState<{ zone: Zone; name: string; seq: number }>();
  const bowl = useRef<HTMLDivElement>(null);
  const { toppings } = board;
  const full = toppings.length >= 2;
  const { tray } = choices(dish);

  function place(name: string, zone: Zone) {
    const rest = toppings.filter(item => item.name !== name);
    if (!name || rest.length >= 2) return;
    if (!toppings.some(item => item.name === name && item.zone === zone)) {
      update([...rest, { name, zone }]);
      pulse(13);
    }
    setLanding(last => ({ name, zone, seq: (last?.seq ?? 0) + 1 }));
    setPicked("");
  }

  function zoneAt(x: number, y: number, rect: DOMRect) {
    const left = (x - rect.left) / rect.width * 100;
    const top = (y - rect.top) / rect.height * 100;
    if (Math.hypot(left - 50, top - 50) > 49) return;
    const distance = (zone: Zone) => Math.hypot(left - centers[zone][0], top - centers[zone][1]);
    return [...zones].sort((a,b) => distance(a) - distance(b))[0];
  }

  function handlers(name: string, tap: () => void) {
    const moved = (e: PointerEvent) => {
      const start = gesture.current;
      return start && Math.hypot(start.x - e.clientX, start.y - e.clientY) > 6;
    };
    return {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        if (!e.isPrimary || e.button !== 0 || !bowl.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        gesture.current = { x: e.clientX, y: e.clientY, id: e.pointerId, rect: bowl.current.getBoundingClientRect() };
      },
      onPointerMove: (e: PointerEvent) => {
        const start = gesture.current;
        if (start?.id !== e.pointerId || !moved(e)) return;
        setDrag({ name, x: e.clientX, y: e.clientY, zone: zoneAt(e.clientX, e.clientY, start.rect) });
      },
      onPointerUp: (e: PointerEvent) => {
        const start = gesture.current;
        if (start?.id !== e.pointerId) return;
        if (moved(e)) {
          const zone = zoneAt(e.clientX, e.clientY, start.rect);
          if (zone) place(name, zone);
          else setPicked(name);
        } else tap();
        gesture.current = undefined;
        setDrag(undefined);
      },
      onPointerCancel: () => { gesture.current = undefined; setDrag(undefined); },
      onClick: (e: React.MouseEvent) => { if (e.detail === 0) tap(); },
    };
  }

  const guiding = useContext(GuideContext);
  const active = drag?.name || picked;
  const hint = drag ? drag.zone ? drag.zone + "で離すと置けます" : "丼の中へ運ぼう"
    : picked ? picked + "を置く場所をタップ"
    : full ? "具を動かすにはタップかドラッグ" : "具を選んで丼をタップ。ドラッグでも置けます";
  return <>
    <div className="serving-tray">
      <LiveBowl dish={dish} board={board} moving={drag?.name} />
      <div className="place-targets" ref={bowl}>
        {zones.map(zone => {
          const [x, y] = centers[zone];
          const item = toppings.find(topping => topping.zone === zone);
          if (!active && !item) return null;
          const name = active || item!.name;
          return <button type="button" className={active ? "drop-zone" : "move-zone"} key={zone}
            data-over={drag?.zone === zone}
            aria-label={active ? name + "を" + zone + "に置く" : name + "を動かす"}
            style={{ left: x + "%", top: y + "%" }}
            {...handlers(name, () => active ? place(name, zone) : setPicked(name))}>
            {active ? zone : ""}
          </button>;
        })}
        {landing && <i aria-hidden="true" key={landing.seq} className="soup-ring"
          style={{ left: centers[landing.zone][0] + "%", top: centers[landing.zone][1] + "%" }} />}
      </div>
    </div>
    {drag && <img aria-hidden="true" className="drag-ingredient" src={toppingPath(drag.name)} style={{ left: drag.x, top: drag.y }} alt="" />}
    <div className="tray-panel">
      {guiding ? <ActionTip>{active ? hint : full ? "位置を直すときは具をタップ" : "具を選んで丼に置こう"}</ActionTip> : <p role="status">{hint}</p>}
      <div className="topping-tray">{tray.map(name => {
        const placed = toppings.find(item => item.name === name);
        return <button key={name} type="button" aria-pressed={active === name} disabled={full && !placed}
          {...handlers(name, () => setPicked(picked === name ? "" : name))}>
          <img draggable={false} src={toppingPath(name)} alt="" />{name}
          {placed && <b aria-hidden="true">✓</b>}
        </button>;
      })}</div>
      <div className="placed-list" aria-live="polite">
        {!toppings.length && <span>具は2種類まで</span>}
        {toppings.map(({name, zone}) => <button key={name} aria-label={name + "を外す"}
          onClick={() => {
            setPicked(""); update(toppings.filter(item => item.name !== name)); pulse();
          }}>{name}・{zone} ×</button>)}
        <button className="undo-place" aria-label="盛り付けをひとつ戻す" disabled={!undo}
          onClick={() => { setPicked(""); undo?.(); pulse(); }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12h-3" />
          </svg>戻す
        </button>
      </div>
    </div>
  </>;
}

type BuilderProps = {
  dish: TrainingChallenge;
  round: number;
  value: Board;
  change: (board: Board) => void;
  stage: number;
  go: (stage: number) => void;
  submit: (photo: string) => void;
};

export function BowlBuilder({ dish, round, value, change, stage, go, submit }: BuilderProps) {
  const { soup, toppings, actions } = value;
  const { menu } = choices(dish);
  const [rendered, setRendered] = useState<{ soup: string; toppings: Topping[]; photo: string }>();
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const update = (fields: Partial<Board>) => change({ ...value, ...fields });
  const [history, setHistory] = useState<Topping[][]>([]);
  const quick = stage === 0 && round === 1 && toppings.length === 0;
  const needsPhoto = quick || stage === 3;
  const placed = toppings.length === 2;
  const completed = [!!soup, placed, actions.filter(Boolean).length === dish.steps.length, value.technique !== undefined];
  const photo = rendered && rendered.soup === soup && rendered.toppings === toppings ? rendered.photo : "";
  useEffect(() => {
    if (!soup || !needsPhoto) return;
    let active = true;
    setFailed(false);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 480;
    drawBowl(canvas, soup, toppings, dish).then(() => {
      if (active) setRendered({ soup, toppings, photo: canvas.toDataURL("image/jpeg", 0.92) });
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [dish, soup, toppings, revision, needsPhoto]);

  const serve = <button className="primary-button full-button" disabled={!photo} onClick={() => submit(photo)}>
    {round}杯目を提出する →
  </button>;
  return <main className="bowl-builder">
    <div className="builder-goal">
      <img src={dish.image} alt="お手本" />
      <div><small>お題 ・ {round}杯目</small><h1>{dish.shortTitle}</h1>
        <p>{dish.soup}スープ ・ {dish.ingredients.slice(1).join("・")}</p>
      </div>
    </div>
    <div className="builder-steps" role="group" aria-label="調理の工程">
      {stages.map((label, index) => <button key={label} aria-current={stage === index ? "step" : undefined}
        data-filled={completed[index]} disabled={index > 0 && !soup} onClick={() => go(index)}>
        <span aria-hidden="true">{completed[index] && index !== stage ? "✓" : index + 1}</span>
        <span className="sr-only">{index + 1} </span>{label}
      </button>)}
    </div>
    {stage === 0 && <>
      <p className="master-request">{dish.message}</p>
      <ActionTip when={!soup}>スープを一つ選ぼう</ActionTip>
      <h2 className="soup-label">どのスープで作る？</h2>
      <div className="soup-tray">{menu.map(item => <button key={item} aria-pressed={soup === item}
        onClick={() => update({ soup: item })}>
        <img src={soupPath(item)} alt="" /><span>{item}</span>{soup === item && <b aria-hidden="true">✓</b>}
      </button>)}</div>
      {quick && <p>まずは具なしで提出して、足りないものを師匠に聞いてみよう。</p>}
    </>}
    {stage === 1 && <>
      <p className="place-goal">{placementGoal(dish)}</p>
      <div className="bowl-studio">
        <Placing dish={dish} board={value}
          update={items => {
            setHistory(current => [...current.slice(-29), toppings]);
            update({ toppings: items });
          }}
          undo={history.length ? () => {
            update({ toppings: history[history.length - 1] });
            setHistory(current => current.slice(0, -1));
          } : undefined} />
      </div>
    </>}
    {stage === 2 && <>
      {dish.steps.length === 1 && <div className="prep-preview">
        <LiveBowl dish={dish} board={value} />
        <p><strong>仕上げの目標</strong>{dish.focus}</p>
      </div>}
      <ActionTip when={!completed[2]}>手順ごとに一つタップ</ActionTip>
      <h2 className="prep-label">どう仕上げる？ <small>各工程で一つ選択</small></h2>
      {dish.steps.map((step, index) => {
        const pair = [step, dish.serving.alternatives[index]];
        if ((index + dish.id.length) % 2) pair.reverse();
        return <fieldset className="prep-choice" key={step}>
          <legend>手順 {index + 1}</legend>
          {pair.map(item => <button type="button" key={item} aria-pressed={actions[index] === item}
            onClick={() => {
              const next = [...actions];
              next[index] = actions[index] === item ? "" : item;
              update({ actions: next });
            }}>{item}</button>)}
        </fieldset>;
      })}
    </>}
    {stage === 3 && <>
      <div className="check-bowl">
        <LiveBowl dish={dish} board={value} />
        <div><strong>{soup}スープ</strong>
          <p>{toppings.length ? toppings.map(item => item.name + "（" + item.zone + "）").join("・") : "具なし"}</p>
          <p>手順 {actions.filter(Boolean).length} / {dish.steps.length} 工程</p>
        </div>
      </div>
      <ActionTip when={!completed[3]}>答えを一つ選んでみよう</ActionTip>
      <section className="quiz-box">
        <h2>師匠の一問</h2>
        <MasterQuestion dish={dish} selected={value.technique} choose={technique => update({ technique })} />
      </section>
      <p>{actions.filter(Boolean).length < dish.steps.length ? "未選択の手順は0点です。" : ""}上の工程を押すと作り直せます。</p>
    </>}
    {failed && needsPhoto && <p role="alert">丼を表示できません。<button onClick={() => setRevision(revision + 1)}>再読み込み</button></p>}
    <div className="builder-actions">
      <ActionTip when={stage !== 1 && completed[stage]}>{quick ? "まずはこの一杯で提出" : stage === 3 ? "師匠に見せよう" : "準備ができたら次へ"}</ActionTip>
      {quick && serve}
      {stage < 3 && <button className={quick ? "outline-button" : "primary-button full-button"}
        disabled={!soup} onClick={() => go(stage + 1)}>
        {quick ? "具ものせてから出す" : ["盛り付けへ", "手順を選ぶ", "師匠の一問へ"][stage]} →
      </button>}
      {stage === 3 && serve}
    </div>
  </main>;
}
