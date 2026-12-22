import type { ReactNode } from "react";
import type { Assessment } from "./experience";
import type { PhotoMark, PhotoReview } from "./photoReview";
import type { TrainingChallenge } from "./training";
import { ScoreReasons } from "./TrainingCheck";
import { ActionTip } from "./TourGuide";

type Props = {
  dish: TrainingChallenge;
  portrait: ReactNode;
  master: string;
  result: Assessment | (PhotoReview & { xp: number });
  first: { score: number; image: string; count: number; marks?: PhotoMark[] };
  photo: string;
  xp: number;
  unlocked?: string;
  retry: (step?: number) => void;
  next: () => void;
  chooseAnother: () => void;
  practice: () => void;
};

export function ExhibitLesson({ dish, portrait, master, result, first, photo, xp, unlocked, retry, next, chooseAnother, practice }: Props) {
  const comparing = first.count > 1;
  const gain = result.score - first.score;
  const byPhoto = "source" in result;
  const personal = byPhoto && result.source === "upload";
  const complete = result.score >= 90;
  const finishedSample = byPhoto && result.source === "after";
  const changes = finishedSample && comparing
    ? result.marks.flatMap(mark => {
        const original = first.marks?.find(item => item.label === mark.label);
        if (!original || mark.points === original.points) return [];
        const diff = mark.points - original.points;
        return [mark.label + (diff > 0 ? "＋" : "") + diff];
      })
    : [];
  const canContinue = comparing || complete || personal;
  const showNext = complete || (byPhoto && comparing);
  const retryLabel = byPhoto
    ? finishedSample ? "自分の写真で試す" : complete ? "別の写真で試す" : "もう一杯、写真で挑戦する →"
    : complete ? "もう一度作る" : "指摘を直して" + (first.count + 1) + "杯目を作る →";
  const retryButton = <button className={showNext ? "outline-button" : "primary-button full-button"} onClick={() => retry()}>
    {retryLabel}
  </button>;
  const nextButton = <button className={showNext ? "primary-button full-button" : "outline-button"} onClick={next}>「私の一杯」を選ぶ →</button>;
  return <main className={byPhoto ? "lesson-round photo-result" : "lesson-round"} data-passed={complete}>
    {byPhoto ? <div className="photo-heading">
      <h1>{dish.shortTitle} ・ {first.count}杯目</h1>
      <small>{personal ? "写真の参考点" : "デモの採点例"}</small>
    </div> : <h1>{dish.shortTitle} ・ {first.count}杯目の採点</h1>}
    {byPhoto && !personal && !comparing ? <figure className="photo-summary">
      <img src={photo} alt="提出したサンプル写真" />
      <figcaption>師匠の採点<span><strong>{result.score}</strong> <b>点</b></span>
        <span className="point-meter" aria-hidden="true"><i style={{ width: result.score + "%" }} /></span>
      </figcaption>
    </figure> : <div className="lesson-pair">
      <figure className={personal && comparing ? "personal-photo" : undefined}>
        <img src={comparing ? first.image : dish.image} alt={comparing ? "自分の1杯目" : "お題の完成例"} />
        <figcaption>{comparing ? <>1杯目 <b>{first.score}点</b></> : "完成例"}</figcaption>
      </figure>
      <span aria-hidden="true">{comparing ? "→" : "と"}</span>
      <figure className={personal ? "personal-photo" : undefined}>
        <img src={photo} alt={"提出した" + first.count + "杯目"} />
        {complete && !byPhoto && <span className="pass-seal" aria-hidden="true">合格</span>}
        <figcaption>{first.count}杯目 <b>{result.score}点</b></figcaption>
      </figure>
    </div>}
    <div className="lesson-gain">
      {comparing ? <strong>初回比 {gain > 0 ? "＋" : gain === 0 ? "±" : ""}{gain}点</strong> : <span>{byPhoto ? "90点で合格" : "デモの満点 90点"}</span>}
      {complete && byPhoto && <span className="pass-seal">合格</span>}
      <span>{result.xp > 0 ? "＋" + result.xp + " XP ・ " : ""}計 {xp} XP</span>
    </div>
    <section className="lesson-coach">
      {portrait}<div><strong>{master} ・ {personal ? "写真からのヒント" : complete ? "お題を達成！" : "ここを直そう"}</strong>
        <p>{result.next}</p>
        {changes.length > 0 && <p className="point-changes" aria-label="1杯目からの内訳">{changes.map(change => <span key={change}>{change}</span>)}</p>}
      </div>
    </section>
    <div className="builder-actions">
      <ActionTip reveal>{showNext ? "学んだ技を自分の一杯に" : byPhoto ? "師匠の助言を2杯目で試そう" : "直したいところから再挑戦"}</ActionTip>
      {showNext ? nextButton : retryButton}
      {canContinue && (showNext ? retryButton : nextButton)}
      {canContinue && <button className="pick-lesson" onClick={chooseAnother}>{unlocked ? unlocked + "のお題で修行を続ける" : "ほかのお題で修行を続ける"}</button>}
    </div>
    {byPhoto ? <section className="scoring-reasons">
      <h2>採点の理由</h2>
      <p>{personal ? "中央の色と明暗を見本と比較した参考点です。具材・スープの種類や味は判定しません。"
        : "サンプル写真ごとに用意した採点と講評の例です。具材の自動判定は行いません。"}</p>
      <dl>{result.marks.map(({ label, points, max, reason }) =>
        <div key={label} data-missed={points < max * .8}>
          <dt>{label}<b>{points} / {max}点</b>
            <span className="point-meter" aria-hidden="true"><i style={{ width: points / max * 100 + "%" }} /></span>
          </dt>
          <dd>{reason}</dd>
        </div>)}</dl>
    </section> : <ScoreReasons dish={dish} result={result} retry={retry} />}
    {(!canContinue || !byPhoto) && <div className="lesson-again">
      {!canContinue && <button onClick={chooseAnother}>ほかのお題を見る</button>}
      {!byPhoto && <button onClick={practice}>自分で採点を試す</button>}
    </div>}
  </main>;
}
