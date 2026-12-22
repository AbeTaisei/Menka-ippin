import type { TrainingChallenge } from "./training";
import type { SelfCheck } from "./experience";
import type { PhotoSource } from "./photoReview";

export type Mix = { soup: string; noodle: string; toppings: string[]; extra: string };
export const emptyMix: Mix = { soup: "", noodle: "", toppings: [], extra: "" };

export function mixTitle({ soup, noodle }: Pick<Mix, "soup" | "noodle">) {
  return [soup, noodle].filter(Boolean).join("の");
}

export function mixRecipe({ soup, noodle, toppings, extra }: Mix) {
  const selected = new Set([...toppings, ...extra.split(/[、・]/).map(item => item.trim()).filter(Boolean)]);
  selected.delete("なし");
  const chashu = selected.delete("チャーシュー") ? "チャーシュー" : "なし";
  return {
    id: "mix", title: mixTitle({ soup, noodle }), soup, noodle, chashu,
    ingredients: [...selected].join("・") || "なし",
    finish: "なし", condiments: "なし", aromaticOil: "なし", commitment: "",
  };
}

// 第一章の記録用に使う写真の見本。
const recipes = [
  { key: "corn", title: "コーン味噌", reason: "コーンの甘みと味噌のコク", soup: "味噌", noodle: "中太麺", ingredients: "コーン・ねぎ・メンマ", chashu: "豚バラ" },
  { key: "lemon", title: "蒸し鶏レモン塩", reason: "レモンでさっぱり", soup: "塩", noodle: "細麺", ingredients: "蒸し鶏・レモン・ねぎ・メンマ", chashu: "豚バラ" },
  { key: "chashu", title: "肉厚チャーシュー麺", reason: "お肉をたっぷり", soup: "醤油", noodle: "中太麺", ingredients: "ねぎ・メンマ", chashu: "豚バラ4枚" },
  { key: "tantan", title: "ピリ辛ごま担々麺", reason: "ごまの香りとラー油の辛み", soup: "担々麺", noodle: "中太麺", ingredients: "肉味噌・青梗菜", chashu: "なし", aromaticOil: "ラー油" },
  { key: "tomato", title: "トマトチーズ麺", reason: "トマトの酸味とチーズのコク", soup: "トマト", noodle: "細麺", ingredients: "ミニトマト・粉チーズ・ねぎ", chashu: "豚バラ" },
  { key: "tanmen", title: "野菜たっぷりタンメン", reason: "シャキシャキの野菜", soup: "塩", noodle: "中太麺", ingredients: "キャベツ・もやし・にんじん・きくらげ", chashu: "なし" },
];

// お題を指定した場合は、以前に挑戦した味を後ろに回す。
export function bowlMenu(currentId: string, practiced: string[]) {
  // コーン味噌とバターコーンは試作前後の写真を一組で使う。
  const group = (id: string) => id === "sweetcorn" ? "corn" : id;
  const recent = new Set(practiced.map(group));
  return recipes.filter(item => item.key !== group(currentId))
    .sort((a, b) => Number(recent.has(a.key)) - Number(recent.has(b.key)))
    .slice(0, 4)
    .map(({ key, ...recipe }) => ({
      ...recipe, id: "menu-" + key, image: "images/training/" + (key === "corn" ? "sweetcorn" : key) + ".jpg",
      aromaticOil: recipe.aromaticOil ?? "なし", condiments: "なし", finish: "なし",
    }));
}

export type MenuBowl = ReturnType<typeof bowlMenu>[number];

type Submission = {
  id: string;
  image: string;
  ingredients?: string;
  effort?: string;
  photoReview?: { source: PhotoSource };
  assessment?: { check: SelfCheck };
};

// 写真から材料を推測しない。写真提出ではお題の配合を試作の出発点にする。
// 画面で盛り付けたときは、選んだスープと具材を優先する。
export function trainingRecipe(dish: TrainingChallenge, submission?: Submission) {
  const check = submission?.assessment?.check;
  const board = check?.board;
  // 自己採点の記録は「スープ、具材、追加した具材」の順。
  const recorded = submission?.ingredients?.split("、").map(item => item.trim());
  const ingredients = board ? board.toppings.map(item => item.name)
    : check && recorded?.[0] === check.soup ? recorded.slice(1).filter(Boolean)
    : check ? [check.main && dish.ingredients[1], check.garnish && dish.ingredients[2]].filter((value): value is string => !!value)
    : dish.ingredients.slice(1);
  const oil = ["ごま油", "ラー油", "香味油"];
  const sample = submission?.photoReview?.source === "after";
  return {
    id: submission?.id ?? dish.id,
    title: dish.title,
    image: submission?.image || dish.image,
    date: sample ? "修行の一杯" : check ? "自分で選んだ材料" : "お題をもとにしたレシピ案",
    soup: board?.soup || check?.soup || dish.soup,
    noodle: sample ? dish.id === "sesame" ? "細麺" : "中太麺" : "",
    ingredients: ingredients.filter(item => item !== "チャーシュー" && !oil.includes(item)).join("・") || "なし",
    chashu: ingredients.includes("チャーシュー") ? "チャーシュー" : "なし",
    aromaticOil: ingredients.filter(item => oil.includes(item)).join("・") || "なし",
    condiments: "なし",
    finish: "なし",
    commitment: submission?.effort?.trim() ?? "",
  };
}

export type TrialIdea = {
  goal: string;
  field: "condiments" | "chashu" | "noodle" | "finish" | "aromaticOil";
  value: string;
  label: string;
  preview?: string;
  title?: string;
  note: string;
};

type Base = ReturnType<typeof trainingRecipe>;

const butterCorn: TrialIdea = {
  goal: "甘みとコクを重ねる", field: "finish", value: "コーンにバターをのせ、ねぎは奥に",
  label: "バターをのせる", note: "バターで引き立つコーンの甘み",
  preview: "images/training/corn.jpg", title: "バターコーン味噌",
};

// お題で扱ったコツを、別のレシピにも持ち込める仕上げ方にする。
const techniques: Record<string, [string, string]> = {
  sudachi: ["具材が映える彩り", "主役の具と薬味を左右に分ける"],
  sesame: ["麺の見せ方", "薬味を片側に寄せて麺を見せる"],
  yakitori: ["具の並べ方", "主役の具の向きをそろえる"],
  nori: ["高さの出し方", "焼きのりを扇形に立てる"],
  sprouts: ["盛り付けの高さ", "具を中央に重ねて高さを出す"],
  sweetcorn: ["ひと口ごとのバランス", "具を小さめに切り、麺の周りに散らす"],
  "egg-miso": ["彩りの対比", "半熟卵の断面に青ねぎを添える"],
  corn: ["余熱の使い方", "具の上でバターを少しずつ溶かす"],
  spicy: ["辛さの調整", "辛味噌を別添えにして途中で溶く"],
  tomato: ["酸味とコクの調和", "トマトの酸味を粉チーズでまろやかにする"],
  lemon: ["具の重ね方", "輪切りレモンを少しずつずらして重ねる"],
  shiitake: ["焼き色の濃淡", "焼きねぎの焦げ目を上に向ける"],
  chashu: ["肉の厚みと味付け", "煮汁を含ませた厚切り肉を添える"],
  tanmen: ["野菜の食感", "炒めた野菜を手早く盛り、歯ごたえを残す"],
  aroma: ["香りと食感", "焦がしねぎ油に白髪ねぎを重ねる"],
  tantan: ["辛みの加減", "ごまだれをよく溶き、ラー油を少しずつ加える"],
  shrimp: ["だしと薬味のバランス", "だしの香りを残すよう香菜は少量にする"],
  curry: ["焼き目と切り方", "焼き野菜の断面をそろえて並べる"],
};

export function lessonIdea(base: Base, lessonId: string): TrialIdea {
  const [goal, value] = techniques[lessonId] ?? ["主役の見せ方", "一番見せたい具を中央に寄せる"];
  if (base.id === "mix") {
    const toppings = [base.chashu, ...base.ingredients.split("・")].filter(item => item && item !== "なし");
    if (toppings.length === 0) {
      return { goal: "麺を美しく見せる", field: "finish", value: "麺の流れをまっすぐそろえる",
        label: "麺の流れをまっすぐそろえる", note: "麺の流れがきれいに見える盛り付け" };
    }
    if (lessonId === "sudachi") {
      const plating = toppings.length > 1 ? "具を左右に分けて麺を見せる" : "具を奥に寄せて麺を見せる";
      return { goal, field: "finish", value: plating, label: plating, note: "具と麺の彩りが引き立つ盛り付け" };
    }
  }
  if (lessonId === "sudachi" && base.id === "menu-corn") {
    return { ...butterCorn, goal: "彩りを引き立てる", label: butterCorn.value };
  }
  return { goal, field: "finish", value, label: value, note: value };
}

export function trialIdeas(base: Base): TrialIdea[] {
  if (base.id === "mix") {
    const thick = base.noodle === "太麺";
    return [
      { goal: "麺の食感を変える", field: "noodle", value: thick ? "細麺" : "太麺",
        label: thick ? "細麺で軽やかに" : "太麺でもっちり", note: thick ? "するっとすすれる細麺" : "太麺のもちもちした食感" },
      { goal: "香りを重ねる", field: "aromaticOil", value: "ごま油をひとたらし", label: "ごま油を加える", note: "ふわっと広がるごま油の香り" },
    ];
  }
  if (base.id === "menu-corn") return [
    butterCorn,
    { goal: "味噌を麺に絡める", field: "noodle", value: "縮れ麺", label: "縮れ麺に変える", note: "縮れ麺に絡む味噌のコク" },
  ];
  // すだち塩の完成サンプルには、同じ器の試作イメージがある。
  const sudachi = base.image === "images/training/sudachi-finish.jpg";
  return [
    { goal: "香りを引き立てる", field: "condiments", value: "刻み大葉", label: "大葉を添える",
      note: "麺をすするたびに広がる大葉の香り",
      title: sudachi ? "大葉香るすだち塩" : undefined,
      preview: sudachi ? "images/training/sudachi-shiso.jpg" : undefined },
    base.chashu && base.chashu !== "なし"
      ? { goal: "食べごたえを出す", field: "noodle", value: "太麺", label: "太麺に変える", note: "太麺のしっかりした歯ごたえ" }
      : { goal: "食べごたえを出す", field: "chashu", value: "豚バラ2枚", label: "チャーシューをのせる",
          note: "厚みのある豚バラの食べごたえ",
          title: sudachi ? "すだち塩チャーシュー麺" : undefined,
          preview: sudachi ? "images/training/sudachi-pork.jpg" : undefined },
  ];
}

const fields = ["soup", "noodle", "ingredients", "chashu", "aromaticOil", "condiments", "finish"] as const;

// 名前、写真、メモの変更だけでは試作を増やさない。
export function sameRecipe(a: Base, b: Base) {
  const normalize = (value: string) => ["なし", "まだ決めていない"].includes(value.trim()) ? "" : value.trim();
  return fields.every(field => normalize(a[field]) === normalize(b[field]));
}

// 試作番号はその配合を最初に試した順。同じ配合なら写真やメモを更新する。
export function saveTrial<T extends Base>(base: Base, trials: T[], next: T) {
  if (sameRecipe(base, next)) return;
  const index = trials.findIndex(trial => sameRecipe(trial, next));
  if (index === -1) return { trials: [...trials, next], compareIndex: trials.length };
  return {
    trials: trials.map((trial, i) => i === index ? next : trial),
    compareIndex: index === trials.length - 1 ? index : trials.length,
  };
}

// 候補は自分で選ぶ。採点や写真の内容から「一番の理由」を確定しない。
export function reasonsFor(base: Base & { reason: string }, cup: Base) {
  const idea = matchingIdea(base, cup);
  const firstIngredient = cup.ingredients.split("・")[0];
  const plating = base.id === "mix" && lessonIdea(base, "sudachi");
  const skill = Object.values(techniques).find(([, finish]) => finish === cup.finish);
  const pairing = cup.noodle && cup.soup && cup.noodle + "と" + cup.soup + "スープの相性";
  const reasons = [
    idea?.note, plating && plating.value === cup.finish && plating.note, cup.finish === butterCorn.value && "コーンの黄色が映える盛り付け",
    skill?.[0], base.id === "mix" && firstIngredient && firstIngredient !== "なし" && firstIngredient + "と" + cup.soup + "の組み合わせ",
    sameRecipe(base, cup) && base.reason, pairing,
    "ひと口目に広がる香り", "最後まで飽きずに飲めるスープ",
  ];
  return reasons.filter((reason): reason is string => !!reason).slice(0, 2);
}

export function matchingIdea(base: Base, trial: Base) {
  const changed = fields.filter(key => trial[key] !== base[key]);
  if (changed.length !== 1) return;
  return trialIdeas(base).find(idea => idea.field === changed[0] && idea.value === trial[idea.field]);
}

// 材料を戻すと仮の名前も戻す。自分で付けた名前は残す。
export function editTrial<T extends Base>(base: Base, current: T, field: typeof fields[number] | "commitment", value: string) {
  const next = { ...current, [field]: value };
  if (base.id === "mix") {
    if (current.title === mixTitle(current)) next.title = mixTitle(next);
    return next;
  }
  const sample = recipes.find(recipe => base.id === "menu-" + recipe.key);
  // 昼の記録で自分が付けた名前を試作の仮名で上書きしない。
  if ((!sample || base.title === sample.title) && current.title === (matchingIdea(base, current)?.title ?? base.title)) {
    next.title = matchingIdea(base, next)?.title ?? base.title;
  }
  return next;
}

// 写真や材料を自分で変更したら、関係のない試作イメージを残さない。
export function trialPhoto(base: Base, trial: Base) {
  if (trial.image !== base.image) return trial.image;
  return matchingIdea(base, trial)?.preview ?? trial.image;
}
