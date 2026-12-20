import type { TrainingChallenge } from "./training";

export type PhotoSource = "before" | "after" | "upload";
export type PhotoMark = { label: string; points: number; max: number; reason: string };
export type PhotoReview = { source: PhotoSource; marks: PhotoMark[]; score: number; next: string };

function review(source: PhotoSource, next: string, marks: PhotoMark[]): PhotoReview {
  return { source, next, marks, score: marks.reduce((sum, item) => sum + item.points, 0) };
}

// 展示用の完成写真だけに対応した講評。来場者の写真には使わない。
const notes: Record<string, [string, string]> = {
  sudachi: ["すだちの輪が重なり、ねぎの濃い緑が淡い塩スープに映えたね。", "奥の一枚を少しずらすと、果肉の模様がもっと見えるよ。"],
  sesame: ["ねぎを片側に寄せたおかげで、油をまとった麺のつやが引き立ったよ。", "ねぎの山を少しほぐすと、高さが出るよ。"],
  yakitori: ["焼き目を上にして並べたね。ねぎの緑が焼き鳥の照りを引き立てているよ。", "真ん中のねぎを少し奥にずらすと、焼き目がつながって見えるよ。"],
  nori: ["奥に立てたのりが扇形に開いたね。手前の麺もよく見えるよ。", "のりの間をもう少し開けて、一枚ずつの輪郭を出そう。"],
  sprouts: ["もやしの山に高さが出たね。手前の緑もいいアクセントだよ。", "外に飛び出したもやしを中央に寄せると、山が際立つよ。"],
  sweetcorn: ["黄色いコーンをまとめたね。ねぎとの色の境目がきれいだよ。", "散らばった数粒も寄せると、黄色がもっと際立つよ。"],
  "egg-miso": ["半熟卵の黄身が二つとも上を向いて、ねぎの緑とよく合うね。", "卵を少し離すと、二つの白身の丸みが見えるよ。"],
  corn: ["コーンを台にしたね。バターが沈まず、白い角まで見えているよ。", "手前のコーンを少し寄せて、スープの余白を作ろう。"],
  spicy: ["肉味噌が中央にまとまり、赤いスープとねぎの緑にメリハリが出たね。", "ねぎを少し脇に寄せると、肉味噌の粒もよく見えるよ。"],
  tomato: ["粉チーズの白とトマトの赤がくっきり分かれたね。", "粉チーズを中央に集めると、トマトのつやをもっと見せられるよ。"],
  lemon: ["白い蒸し鶏と黄色いレモンが分かれて、両方の色が引き立ったよ。", "レモンを少しずらして二枚の輪を見せよう。"],
  shiitake: ["しいたけの焼き色と長ねぎの白が隣り合い、香ばしさが伝わるね。", "しいたけを少しずつずらすと、焼き目がもっと見えるよ。"],
  chashu: ["チャーシューの断面をずらして並べたね。照りと脂の白さがよく見えるよ。", "一枚ずつの重なりを浅くして、肉の厚さも見せよう。"],
  tanmen: ["山盛りの野菜にきくらげの黒が入り、色も高さも出たね。", "手前の野菜を少し寄せると、澄んだスープが見えるよ。"],
  aroma: ["白いねぎの下から、焦がしねぎと香味油のつやがのぞいているね。", "白髪ねぎの向きをそろえると、焦がしねぎの色が際立つよ。"],
  tantan: ["青梗菜の緑とラー油の赤が引き立て合っているね。", "葉を少し広げると、茎から葉先までの色の変化も見えるよ。"],
  shrimp: ["海老の朱色が香菜の緑を囲んで、主役がはっきりしたね。", "奥の海老の上から香菜を少しずらすと、身の丸みが見えるよ。"],
  curry: ["かぼちゃの黄となすの紫が分かれて、焼き目もよく見えるね。", "なすをもう少し開くと、切り口の焼き色も見せられるよ。"],
};

export function sampleReview(dish: TrainingChallenge, source: "before" | "after") {
  const [, main, garnish] = dish.ingredients;
  const [praise, tip] = notes[dish.id];
  const finished = source === "after";
  const missing = "主役の" + main + "と" + garnish + "がまだないね。";
  return review(source, finished ? praise : missing + dish.coaching, [
    { label: "スープ", points: 25, max: 25, reason: "この見本はお題と同じ" + dish.soup + "スープ。" },
    { label: "具材", points: finished ? 35 : 0, max: 35, reason: finished
      ? main + "で25点、" + garnish + "で10点。二つともそろったね。"
      : "麺とスープだけ。" + main + "の25点と" + garnish + "の10点が足りないよ。" },
    { label: "盛り付け", points: finished ? 20 : 5, max: 25, reason: finished
      ? "あと5点で満点！ " + tip
      : "麺を寄せた分で5点。空いたところに" + main + "を盛ろう。" },
    { label: "彩り", points: finished ? 15 : 2, max: 15, reason: finished
      ? praise : "麺とスープの色だけで単調だね。" + garnish + "を添えて、色やつやに変化を出そう。" },
  ]);
}

// 端末に読み込んだ写真の中央を同じ大きさで測る。食品の種類は推定しない。
export const sampleSize = 128;
export const sampleRadius = .47;
const colors = ["赤", "橙", "黄", "緑", "青", "紫", "白", "灰", "黒"] as const;
type Tone = typeof colors[number];
export type PhotoFeatures = {
  palette: number[];
  colors: Record<Tone, number>;
  light: number;
  contrast: number;
  edges: number;
};

export function measurePhoto(rgba: Uint8ClampedArray): PhotoFeatures {
  const n = sampleSize;
  if (rgba.length !== n * n * 4) throw Error("size");
  const gray = new Float32Array(n * n);
  const palette = new Array<number>(colors.length * 4).fill(0);
  const shares: Record<Tone, number> = { 赤: 0, 橙: 0, 黄: 0, 緑: 0, 青: 0, 紫: 0, 白: 0, 灰: 0, 黒: 0 };
  let count = 0, sum = 0, squares = 0, edges = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
      const light = gray[i] = .299 * r + .587 * g + .114 * b;
      // 器の外にある背景と隅の影を減らす。
      if ((x + .5 - n / 2) ** 2 + (y + .5 - n / 2) ** 2 > (n * sampleRadius) ** 2) continue;
      const max = Math.max(r, g, b), delta = max - Math.min(r, g, b);
      let tone: Tone;
      if (light < 40) tone = "黒";
      else if (delta < 24 || delta / max < .16) tone = light > 182 ? "白" : "灰";
      else {
        const hue = (360 + 60 * (max === r ? (g-b) / delta : max === g ? 2 + (b-r) / delta : 4 + (r-g) / delta)) % 360;
        tone = hue < 16 || hue >= 345 ? "赤" : hue < 43 ? "橙" : hue < 64 ? "黄" : hue < 170 ? "緑" : hue < 260 ? "青" : "紫";
      }
      shares[tone]++;
      palette[colors.indexOf(tone) * 4 + Math.floor(light / 64)]++;
      count++;
      sum += light;
      squares += light ** 2;
      if (Math.max(Math.abs(light - gray[i - 1]), Math.abs(light - gray[i - n])) > 24) edges++;
    }
  }
  const light = sum / count;
  for (const name of colors) shares[name] /= count;
  return {
    palette: palette.map(value => value / count), colors: shares, light,
    contrast: Math.sqrt(Math.max(0, squares / count - light ** 2)), edges: edges / count,
  };
}

// 各見本で着目する色だけを指定し、面積は両方の写真から測定する。
const accents: Record<string, Tone> = {
  sudachi: "緑", sesame: "緑", yakitori: "緑", nori: "黒", sprouts: "白", sweetcorn: "黄",
  "egg-miso": "黄", corn: "黄", spicy: "赤", tomato: "赤", lemon: "黄", shiitake: "黒",
  chashu: "緑", tanmen: "緑", aroma: "黒", tantan: "緑", shrimp: "緑", curry: "黄",
};
const percent = (value: number) => Math.round(value * 1000) / 10 + "％";
const similar = (a: number, b: number) => a === b ? 1 : Math.min(a, b) / Math.max(a, b);

// 見本と同じ尺度で毎回計算する。提出順、ファイル名、見本の講評は参照しない。
export function comparePhoto(dish: TrainingChallenge, photo: PhotoFeatures, target: PhotoFeatures) {
  const overlap = photo.palette.reduce((sum, share, i) => sum + Math.min(share, target.palette[i]), 0);
  const accent = accents[dish.id];
  const area = photo.colors[accent], goal = target.colors[accent];
  const clarity = similar(photo.edges, target.edges);
  const lighting = similar(photo.contrast, target.contrast) * (1 - Math.abs(photo.light - target.light) / 255);
  const marks: PhotoMark[] = [
    { label: "色合い", points: Math.round(40 * overlap), max: 40,
      reason: "見本と色・濃さが重なる割合は" + percent(overlap) + "。" + (overlap < .8 ? "丼を中央に寄せて、スープも見せよう。" : "全体の色合いが近いね。") },
    { label: "差し色", points: Math.round(25 * similar(area, goal)), max: 25,
      reason: accent + "の面積は" + percent(area) + "。見本は" + percent(goal) + "。" +
        (area < goal * .75 ? accent + "が隠れないように盛ってみよう。" : area > goal * 1.3 ? "一か所に寄せてほかの色も見せよう。" : "色の分量が近いね。") },
    { label: "明暗", points: Math.round(20 * lighting), max: 20,
      reason: "平均の明るさは" + Math.round(photo.light) + "、見本は" + Math.round(target.light) + "（最大255）。" +
        (lighting >= .8 ? "明暗の差も近いね。" : photo.light < target.light ? "器に落ちた影を減らそう。" : "照明を横から当てて陰影を出そう。") },
    { label: "輪郭", points: Math.round(15 * clarity), max: 15,
      reason: "明るさが急に変わる部分は" + percent(photo.edges) + "。見本は" + percent(target.edges) + "。" +
        (clarity >= .75 ? "細部の見え方が近いね。" : photo.edges < target.edges ? "主役の具にピントを合わせよう。" : "背景を減らして具を目立たせよう。") },
  ];
  const weakest = marks.reduce((a, b) => a.points / a.max < b.points / b.max ? a : b);
  const summary = weakest.points / weakest.max < .8 ? weakest.reason : "見本に近い色と明暗だね。";
  return review("upload", summary + " " + dish.coaching, marks);
}
