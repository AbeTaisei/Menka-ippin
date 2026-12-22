import { useLayoutEffect, useRef, useState } from "react";

import { ActionTip } from "./TourGuide";

export type Person = "tomoko" | "kenta";
export const personName = (person: Person) => person === "tomoko" ? "智子" : "健太";
export const otherPerson = (person: Person): Person => person === "tomoko" ? "kenta" : "tomoko";
export type Message = {
  author: Person;
  text: string;
  time: string;
  example?: boolean;
};

export function ChatIcon() {
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 18H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6l-5 4z" />
    <path d="M7 9h10M7 13h6" />
  </svg>;
}

type Props = {
  person: Person;
  owner: boolean;
  guided?: boolean;
  messages: Message[];
  send: (text: string) => void;
  switchUser?: () => void;
  remove?: (message: Message) => void;
};

export function DishChat({ person, owner, messages, send, switchUser, remove, guided }: Props) {
  const [value, setValue] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const lastCount = useRef(messages.length);
  const suggestions = owner
    ? [messages.length ? "ありがとう！" : "盛り付け、どうかな？", "今度一緒に作ろう"]
    : ["おいしそう！", "コツを教えて！"];
  const limit = 160;
  useLayoutEffect(() => {
    const container = log.current;
    if (!container) return;
    const added = messages.length - lastCount.current;
    lastCount.current = messages.length;
    if (added > 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const bubbles = container.querySelectorAll(".chat-line p");
      Array.from(bubbles).slice(-added).forEach((bubble, index) => {
        bubble.animate?.([{ opacity: .1, translate: "0 7px", scale: .97 }, { opacity: 1, translate: "0 0", scale: 1 }],
          { duration: 175, delay: index * 130, fill: "backwards", easing: "ease-out" });
      });
    }
    container.scrollTop = container.scrollHeight;
  }, [messages.length]);

  return <section className="dish-chat" aria-label="この一杯のチャット">
    <div className="chat-heading"><h2><ChatIcon />チャット</h2>
      {switchUser
        ? <button onClick={switchUser} disabled={!!value.trim()}>{personName(otherPerson(person))}に切り替え</button>
        : <span>デモ・返信は見本</span>}
    </div>
    <div className="chat-log" role="log" aria-label="メッセージ" ref={log}>
      {!guided && !messages.length && <p className="chat-empty">{owner ? "この投稿への感想に返信できます。" : "ひと言で感想を伝えよう。"}</p>}
      {messages.map((item, index) => <div className="chat-line" key={index} data-mine={item.author === person}>
        <div><span>{personName(item.author)}{item.example ? "（返信例）" : ""}</span>
          <time>{item.time}</time>
          {remove && item.author === person && <button aria-label={item.text + "を取り消す"} onClick={() => {
            if (window.confirm("このメッセージを取り消しますか？")) remove(item);
          }}>取り消す</button>}
        </div>
        <p>{item.text}</p>
      </div>)}
    </div>
    <ActionTip when={guided === true}>{value.trim() ? "書けたら「送信」をタップ" : "ひと言をタップして送信"}</ActionTip>
    <div className="chat-suggestions" role="group" aria-label="タップで送信">
      {suggestions.map(text => <button type="button" key={text} aria-label={text + "を送信"} disabled={!!value.trim()} onClick={() => { send(text); setValue(""); }}>{text} <span aria-hidden="true">↗</span></button>)}
    </div>
    <form onSubmit={event => {
      event.preventDefault();
      if (!value.trim()) return;
      send(value.trim());
      setValue("");
      if (guided) event.currentTarget.querySelector("input")?.blur();
    }}>
      <input type="text" value={value} onChange={event => setValue(event.target.value)} maxLength={limit}
        onKeyDown={event => { if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault(); }}
        aria-label="メッセージを入力" placeholder="メッセージを入力" enterKeyHint="send" />
      <button className="chat-send" disabled={!value.trim()}>送信</button>
    </form>
    <small>{personName(person)}として送信 ・ {switchUser ? "このブラウザー内のみ" : "保存されません"}{value && "　" + value.length + "/" + limit}</small>
  </section>;
}
