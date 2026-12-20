import type { Difficulty, TrainingChallenge } from "./training";

export const ranks = ["入門", "見習い", "一人前", "熟練", "達人"];
export const thresholds = [0, 150, 650, 1300, 2200];
export const factors: Record<Difficulty, number> = { 初級: 1, 中級: 2, 上級: 3 };
export const rankFor = (xp: number) => thresholds.filter(value => value <= xp).length - 1;

export const zones = ["奥", "左", "中央", "右", "手前"] as const;
export type Zone = typeof zones[number];
export type Topping = { name: string; zone: Zone };
export type Board = {
  soup: string;
  toppings: Topping[];
  actions: string[];
  technique?: number;
};

export const emptyBoard: Board = { soup: "", toppings: [], actions: [] };

export function placementGoal(dish: TrainingChallenge) {
  const [, main, garnish] = dish.ingredients;
  const { target, second } = dish.serving;
  const destination = { 別: "別の位置に", 重ねる: "その上に", 手前: "手前に", 中央: "中央に" }[second];
  return main + "は" + (target === "端" ? "左か右" : target) + "に、" + garnish + "は" + destination + "置こう。";
}

export function checkBoard(dish: TrainingChallenge, board: Board): SelfCheck {
  const { soup, toppings, actions, technique } = board;
  const { target, second } = dish.serving;
  const [, mainName, garnishName] = dish.ingredients;
  const main = toppings.find(item => item.name === mainName);
  const garnish = toppings.find(item => item.name === garnishName);
  const arrangement = target === "端" ? main?.zone === "左" || main?.zone === "右" : main?.zone === target;
  const appetizing = second === "重ねる" ? garnish?.zone === main?.zone
    : second === "別" ? garnish?.zone !== main?.zone : garnish?.zone === second;
  return {
    ...emptyCheck, board, soup, main: !!main, garnish: !!garnish, technique,
    finished: dish.steps.flatMap((step, index) => actions[index] === step ? [index] : []),
    arrangement: !!main && arrangement, appetizing: !!garnish && appetizing,
  };
}

export type SelfCheck = {
  board?: Board;
  soup: string;
  main: boolean;
  garnish: boolean;
  finished: number[];
  arrangement: boolean;
  appetizing: boolean;
  before: string;
  after: string;
  technique?: number;
};

export const emptyCheck: SelfCheck = {
  soup: "", main: false, garnish: false, finished: [],
  arrangement: false, appetizing: false, before: "", after: "",
};

// 展示では丼に置いた具と位置、通常版では本人の申告だけを根拠にする。
function explain(dish: TrainingChallenge, check: SelfCheck) {
  const [, main, garnish] = dish.ingredients;
  const supplied = check.board?.toppings.map(item => item.name)
    ?? [check.main && main, check.garnish && garnish].filter(Boolean);
  const missing = [!check.main && main, !check.garnish && garnish].filter(Boolean).join("と");
  const soup = check.soup === dish.soup ? dish.soup + "スープがお題と一致。"
    : (check.soup ? "選んだのは" + check.soup + "。" : "スープが未選択。") + "お題は" + dish.soup + "スープだよ。";
  const ingredients = missing
    ? check.board
      ? (supplied.length ? supplied.join("・") + "を使用。" : "麺とスープだけ。") + missing + "が足りないよ。"
      : "具材欄で" + missing + "が未選択だよ。"
    : "主役の" + main + "で15点、" + garnish + "で5点。";
  const missed = dish.steps.flatMap((step, index) => {
    if (check.finished.includes(index)) return [];
    const action = check.board?.actions[index];
    return [(action ? "「" + action + "」ではお題と違うよ。" : "未選択。") + "手順" + (index + 1) + "は「" + step + "」。"];
  });
  const steps = missing
    ? "指定の具材がそろわず手順は0点。" + (check.board?.actions.some(Boolean) ? missed.join(" ") : "まずは「" + dish.steps[0] + "」から。")
    : missed.length ? missed.join(" ") + " " + dish.coaching
    : "全" + dish.steps.length + "工程をお題どおりに実施。 " + dish.coaching;
  const positions = check.board?.toppings.map(item => item.name + "は" + item.zone).join("、");
  const plate = missing ? "具がそろわず配置を評価できないよ。" + (check.board ? placementGoal(dish) : "")
    : check.board && (!check.arrangement || !check.appetizing)
      ? positions + "。" + (check.arrangement ? "主役の位置は合格。" : "") + placementGoal(dish)
      : !check.arrangement ? "見せ方の目標「" + dish.plating + "」が未達だよ。"
      : !check.appetizing ? "彩り・余白が未確認。具を寄せて麺やスープも見せよう。"
      : missed.length ? "配置は合格。手順が未完成で仕上げの5点がつかなかったよ。"
      : positions ? positions + "。狙いどおりの配置だね。" : "「" + dish.plating + "」と彩り・余白を両方確認。";
  const answer = check.technique === undefined ? undefined : dish.quiz.options[check.technique];
  const reply = check.technique === dish.quiz.answer ? "正解。 " + dish.quiz.hint
    : (answer ? "「" + answer + "」は不正解。" : "未回答。") + "正解は「" + dish.quiz.options[dish.quiz.answer] + "」。" + dish.quiz.hint;
  const quiz = missing ? "指定の具材がそろわず0点。" + (answer ? reply : "具を足して挑戦しよう。") : reply;
  const taste = check.board ? "展示では味を記録しないため対象外。操作で取れるのは90点まで。"
    : !check.main ? main + "を使った一杯で食べ比べよう。"
    : !dish.tasting.options.includes(check.before) ? "最初の一口が未記録。「" + dish.tasting.question + "」を確かめよう。"
    : !dish.tasting.options.includes(check.after) ? "もう一口の記録がないよ。「" + dish.tasting.action + "」を試そう。"
    : check.before + " → " + check.after + "。変化の大きさに関係なく、両方の記録で10点。";
  const reasons = { スープ: soup, 具材: ingredients, 手順: steps, 盛り付け: plate, 師匠の一問: quiz, 食べ比べ: taste };
  const problems = [
    check.soup !== dish.soup && soup,
    missing && (check.soup !== dish.soup ? ingredients
      : check.board && !supplied.length ? dish.soup + "スープの25点だけだよ。" + missing + "がなく、手順と盛り付けも0点。" + placementGoal(dish)
      : ingredients + " 指定の具材がそろわないと、手順と盛り付けも0点だよ。"),
    !missing && missed.length > 0 && (missed[0] + " " + dish.coaching),
    !missing && (!check.arrangement || !check.appetizing) && plate,
    !missing && check.technique !== dish.quiz.answer && quiz,
    !check.board && check.main && (!check.before || !check.after) && taste,
  ].filter(Boolean);
  const next = problems.length ? problems.slice(0, 2).join(" ") : dish.focus + "を押さえたね。 " + dish.coaching;
  return { reasons, next };
}

export const maximum = { スープ: 25, 具材: 20, 手順: 20, 盛り付け: 15, 師匠の一問: 10, 食べ比べ: 10 };
export const reasonsFor = (dish: TrainingChallenge, check: SelfCheck) => explain(dish, check).reasons;

export function assess(dish: TrainingChallenge, check: SelfCheck, previousBest: number) {
  const soupMatch = check.soup === dish.soup;
  const done = dish.steps.filter((_, index) => check.finished.includes(index)).length;
  const first = check.main && dish.tasting.options.includes(check.before);
  const comparison = first && dish.tasting.options.includes(check.after);
  const ingredientsReady = check.main && check.garnish;
  const technique = check.technique === dish.quiz.answer;
  // 手順と盛り付けは、指定の具材がそろって初めて評価できる。
  const plated = ingredientsReady && check.arrangement;
  const points = {
    スープ: soupMatch ? 25 : 0,
    具材: (check.main ? 15 : 0) + (check.garnish ? 5 : 0),
    手順: ingredientsReady ? Math.round(20 * done / dish.steps.length) : 0,
    盛り付け: plated ? (check.appetizing && done === dish.steps.length ? 15 : 10) : 0,
    師匠の一問: ingredientsReady && technique ? 10 : 0,
    食べ比べ: comparison ? 10 : first ? 5 : 0,
  };
  const score = Object.values(points).reduce((sum, value) => sum + value, 0);
  const xp = Math.max(0, score - previousBest) * factors[dish.difficulty];
  const tasting = dish.tasting;
  const observation = first
    ? tasting.question + "　" + check.before + (comparison ? " → " + check.after : "")
    : "";
  const tasteTip = comparison ? tasting.tips[tasting.options.indexOf(check.after)] : undefined;
  const { next } = explain(dish, check);
  return { points, score, previousBest, xp, observation, tasteTip, next, check };
}

export type Assessment = ReturnType<typeof assess>;

type Entry = { id: string; assessment?: Assessment; photoReview?: { xp: number }; carryXp?: number };
export const isSample = (item: Entry) => item.id.startsWith("demo-training-");

export function totalExperience(items: Entry[]) {
  return items.reduce((sum, item) => sum + (item.assessment?.xp ?? item.photoReview?.xp ?? item.carryXp ?? 0), 0);
}

// Only the old version counted sample submissions towards an earned rank.
// Preserve its unlocked levels once, without regrading old photos or sample scores.
export function migrateHistory<T extends Entry>(items: T[]): T[] {
  const older = items.filter(item => !item.assessment);
  const first = older.find(item => !isSample(item));
  if (!first || first.carryXp !== undefined) return items;
  const carryXp = thresholds[Math.min(thresholds.length - 1, Math.floor(older.length / 3))];
  return items.map(item => item === first ? { ...item, carryXp } : item);
}
