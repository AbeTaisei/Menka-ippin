import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import type { TrainingChallenge } from "./training";
import { soupPath } from "./BowlBuilder";
import { comparePhoto, measurePhoto, sampleAdvice, samplePhoto, sampleReview, sampleRadius, sampleSize, type PhotoReview } from "./photoReview";
import { pulse } from "./interaction";
import { ActionTip } from "./TourGuide";

type Selection = { image: string; source: "before" | "after" }
  | { image: string; source: "upload"; width: number; height: number };
type Props = {
  dish: TrainingChallenge;
  portrait: ReactNode;
  master: string;
  round: number;
  previous?: { image: string; result: PhotoReview };
  submit: (image: string, review: PhotoReview) => void;
  board: () => void;
};

async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

// 縦横比を保ち、見本と持ち込み写真を同じ解像度上限・圧縮率にそろえる。
async function resize(src: string) {
  const picture = await loadImage(src);
  const { naturalWidth: width, naturalHeight: height } = picture;
  const scale = Math.min(1, 1080 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("canvas");
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return { image: canvas.toDataURL("image/jpeg", .9), width: canvas.width, height: canvas.height };
}

export async function readPhoto(file: File) {
  const url = URL.createObjectURL(file);
  try {
    return await resize(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function features(src: string) {
  const image = await loadImage(src);
  const size = Math.min(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = sampleSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("canvas");
  ctx.drawImage(image, (image.naturalWidth - size) / 2, (image.naturalHeight - size) / 2,
    size, size, 0, 0, sampleSize, sampleSize);
  return measurePhoto(ctx.getImageData(0, 0, sampleSize, sampleSize).data);
}

export function PhotoLesson({ dish, portrait, master, round, previous, submit, board }: Props) {
  const [selected, select] = useState<Selection>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const camera = useRef<HTMLInputElement>(null);
  const photos = useRef<HTMLInputElement>(null);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  const own = selected?.source === "upload";
  const last = previous?.result.source;
  const example = samplePhoto(dish, soupPath(dish.soup), last);
  const personalOnly = last === "after";
  const changedMethod = !!(previous && selected && (last === "upload") !== own);
  const attemptNumber = personalOnly || changedMethod ? 1 : round;
  const reference = !previous || personalOnly;
  const demo = !!selected && !own;
  const sampleLabel = last === "upload" ? "サンプルで最初から" : last === "before" ? "仕上げた写真を使う" : "1杯目の写真を使う";

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type) || file.size > 20 * 1024 * 1024) {
      setError("20 MB以内の写真を選んでください。JPEG・PNGがおすすめです。");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const photo = await readPhoto(file);
      if (active.current) select({ ...photo, source: "upload" });
    } catch {
      setError("写真を開けませんでした。JPEG・PNG形式の写真で試してください。");
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (!selected || busy) return;
    const { image, source } = selected;
    setBusy(true);
    setError("");
    try {
      let result: PhotoReview;
      if (source === "upload") {
        const [photo, target] = await Promise.all([features(image), resize(dish.image).then(target => features(target.image))]);
        if (photo.contrast < 4) {
          setError("中央の明暗の差が小さく、比較できません。丼を中央に入れて撮り直してください。");
          return;
        }
        result = comparePhoto(dish, photo, target);
      } else {
        result = sampleReview(dish, source);
      }
      if (active.current) {
        pulse(14);
        submit(image, result);
      }
    } catch {
      setError("見本と比較できませんでした。別の写真かサンプル写真で試してください。");
    } finally {
      setBusy(false);
    }
  };

  return <main className="photo-lesson" data-sample={!!example && last !== "upload"} aria-busy={busy}>
    <div className="photo-brief">{portrait}<div>
      <small>{master}からの依頼</small>
      <h1>{dish.shortTitle} <span>{attemptNumber}杯目</span></h1>
    </div></div>
    <p className="master-request">{dish.message}</p>
    <figure className="photo-frame" data-selected={!!selected} data-personal={selected ? own : last === "upload"}>
      <img key={selected?.source ?? "target"} src={selected?.image ?? (reference ? dish.image : previous.image)}
        alt={selected ? "提出する一杯" : reference ? dish.title + "の完成例" : "前回提出した一杯"} />
      {own && <svg className="photo-area" viewBox={"0 0 " + selected.width + " " + selected.height} aria-hidden="true">
        <circle cx={selected.width / 2} cy={selected.height / 2} r={Math.min(selected.width, selected.height) * sampleRadius}
          fill="none" stroke="white" strokeWidth="1.5" strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
      </svg>}
      <figcaption>{selected ? own ? "あなたの写真" : "サンプル写真"
        : reference ? "お題の完成例" : "前の一杯 ・ " + previous.result.score + "点"}</figcaption>
      {!selected && reference && <p>{dish.soup}スープ ・ {dish.ingredients.slice(1).join(" ・ ")}</p>}
      {demo && <p>{example?.label}</p>}
    </figure>
    {!selected && !reference && <p className="photo-reminder">{previous.result.source === "before" ? sampleAdvice(dish) : previous.result.next}</p>}
    {error && <p role="alert" className="photo-error">{error}</p>}
    {selected ? <>
      <p className="photo-note" aria-live="polite">{own
        ? "白い円の中の色や明暗を見本と比べます。具材や味は判定しません。"
        : "デモ用の写真です。提出すると師匠の講評例が出ます。"}</p>
      {changedMethod && <p className="photo-reminder">採点の基準が変わるので、1杯目から比べます。</p>}
      <ActionTip when={!busy && !error}>{attemptNumber > 1 ? "提出して1杯目と比べよう" : "この一杯を師匠に見せよう"}</ActionTip>
      <button className="primary-button full-button" disabled={busy} onClick={send}>
        {busy ? "写真を比較中…" : "師匠に写真を提出する →"}</button>
      <ActionTip when={!!error}>別の写真を選ぼう</ActionTip>
      <button className="outline-button full-button" disabled={busy} onClick={() => { select(undefined); setError(""); }}>写真を選び直す</button>
    </> : <>
      {example && <>
        <ActionTip when={!busy && last !== "upload"}>{last === "before" ? "助言を試した2杯目を選ぼう" : "まずはサンプルで挑戦"}</ActionTip>
        <button className="photo-example" disabled={busy} onClick={() => { setError(""); select(example); pulse(); }}>
          <img src={example.image} alt="" />
          <span><small>{example.label}（例）</small>
            <strong>{sampleLabel}</strong></span><span aria-hidden="true">›</span>
        </button>
      </>}
      {personalOnly && <p className="photo-reminder">サンプルの比較は完了です。自分の写真で新しく1杯目から試せます。</p>}
      <ActionTip when={!busy && (personalOnly || last === "upload")}>{personalOnly ? "自分の写真で挑戦" : "別の写真を選んで比べよう"}</ActionTip>
      <div className="photo-inputs">
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={choose} aria-label="カメラで撮る" />
        <input ref={photos} type="file" accept="image/*" hidden onChange={choose} aria-label="端末の写真" />
        <button className={example && last !== "upload" ? "outline-button" : "primary-button"} disabled={busy} onClick={() => camera.current?.click()}>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M3 7h4l2-3h6l2 3h4v13H3z" /><circle cx="12" cy="13" r="4" /></svg>撮影する</button>
        <button className="outline-button" disabled={busy} onClick={() => photos.current?.click()}>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8" cy="8" r="1.5" /><path d="m4 18 5-5 3 3 5-6 4 5" /></svg>写真を選ぶ</button>
      </div>
      <p className="photo-note" role="status">{busy ? "写真を読み込み中…" : "端末内で比較。写真は送信・保存しません。"}</p>
      {!previous && <button className="photo-alternate" disabled={busy} onClick={board}>画面で盛り付けを試す</button>}
    </>}
  </main>;
}
