import { useLayoutEffect, useRef } from "react";
import "./shareComplete.css";

export type ShareReceipt = {
  cups: { title: string; image: string }[];
  demo?: boolean;
  daily?: boolean;
  updated?: boolean;
  postId?: string;
};

// 完了表示を読んでから進める。アニメーションの終了は画面遷移の条件にしない。
export function ShareComplete({ receipt, done }: { receipt: ShareReceipt; done: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const { cups, demo, updated } = receipt;
  return <dialog ref={dialog} className="share-complete" aria-labelledby="sent-title" aria-describedby="sent-cups sent-info"
    onCancel={event => { event.preventDefault(); done(); }}>
    <div className="sent-art" aria-hidden="true">
      {cups.map((cup, i) => <div className="sent-print" key={i}>
        {cup.image ? <img src={cup.image} alt="" /> : <b>{cup.title}</b>}
      </div>)}
      <svg className="sent-check" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="29" fill="#42643d" stroke="#fffaf1" strokeWidth="5" />
        <path d="m18 32 10 10 18-21" pathLength="1" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </div>
    <h2 id="sent-title">{updated ? "投稿を更新しました" : cups.length + "杯を共有しました"}</h2>
    <div id="sent-cups">{cups.map((cup, i) => <p key={i}>{cup.title}</p>)}</div>
    <p id="sent-info">{demo ? "デモのため、家族には送信されません。" : "このブラウザー内だけで共有されます。"}</p>
    <button className="primary-button" onClick={done}>{receipt.daily ? "記録に戻る" : demo ? "みんなの投稿を見る →" : receipt.postId ? "投稿を見る →" : "閉じる"}</button>
  </dialog>;
}
