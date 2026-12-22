import { useRef, useState, type ChangeEvent } from "react";
import { readPhoto } from "./PhotoLesson";
import { updatePhoto } from "./albumPhotos";
import "./albumEntry.css";

export type QuickRamen = {
  id: string;
  title: string;
  image: string;
  note: string;
  date: string;
  shared?: boolean;
  photoSaved?: boolean;
};

type Props = {
  entry: QuickRamen;
  save: (item: QuickRamen) => void;
};

export function AlbumEntry({ entry, save }: Props) {
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState(entry.image);
  const [keepPhoto, setKeepPhoto] = useState(!!entry.photoSaved);
  const [title, setTitle] = useState(entry.title);
  const [note, setNote] = useState(entry.note);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const uploaded = image.startsWith("data:image/");
  const needsPhoto = !entry.id && !image;
  const named = !!title.trim();
  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    setBusy(true);
    setError("");
    try {
      const photo = await readPhoto(file);
      setImage(photo.image);
      setKeepPhoto(false);
    } catch {
      setError("写真を読み込めません。別の写真を選んでください。");
    } finally {
      setBusy(false);
    }
  };
  const submit = async () => {
    if (busy || needsPhoto || !named) return;
    const id = entry.id || "quick-" + Date.now();
    const photoSaved = keepPhoto && (uploaded || !!entry.photoSaved && !image);
    setBusy(true);
    setError("");
    try {
      if (photoSaved && uploaded && (!entry.photoSaved || image !== entry.image)) await updatePhoto(id, image);
      else if (!photoSaved && entry.photoSaved) await updatePhoto(id);
      save({ ...entry, id, image, title: title.trim(), note: note.trim(), photoSaved,
        date: entry.date || new Date().toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" }) });
    } catch {
      setError(photoSaved ? "写真を保存できませんでした。チェックを外すと名前とメモを残せます。" : "写真を削除できませんでした。もう一度お試しください。");
    } finally {
      setBusy(false);
    }
  };

  return <main className="content quick-create album-entry">
    <fieldset disabled={busy}>
      <legend>一杯の写真</legend>
      <input className="hidden-input" ref={camera} type="file" accept="image/*" capture="environment" onChange={choose} aria-label="撮影" />
      <input className="hidden-input" ref={picker} type="file" accept="image/*" onChange={choose} aria-label="端末の写真" />
      {image ? <div className="quick-photo">
        <img src={image} alt={title || "記録する一杯"} />
        <button onClick={() => { setImage(""); setKeepPhoto(false); setError(""); }}>写真を外す</button>
      </div> : <div className="quick-photo-actions">
        <button className="primary-button" onClick={() => camera.current?.click()}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg>写真を撮る
        </button>
        <button className="outline-button" onClick={() => picker.current?.click()}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="2"/><path d="m4 19 6-6 3 3 4-5 4 5"/></svg>端末から選ぶ
        </button>
      </div>}
      {!image && <button className="sample-button" onClick={() => {
        setImage("images/yofukashi-tamago.png");
        if (!named) setTitle("たまごラーメン");
        setKeepPhoto(false); setError("");
      }}>見本の写真で試す ›</button>}
      {(uploaded || (entry.photoSaved && !image && keepPhoto)) && <label className="keep-photo">
        <input type="checkbox" checked={keepPhoto} onChange={e => setKeepPhoto(e.target.checked)} />
        <span>写真もこのブラウザーに保存
          <small>{keepPhoto ? "この端末の利用者が閲覧できます。" : entry.photoSaved ? "保存すると保管中の写真を削除します。" : "チェックなしの場合、写真は再読み込みで消えます。"}</small>
        </span>
      </label>}
      {entry.photoSaved && !uploaded && !keepPhoto &&
        <p className="auto-date">変更を保存すると、この記録の写真をブラウザーから削除します。</p>}
      <label className="field-label">一杯の名前 <span className="required-mark">必須</span>
        <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="例：お昼のコーン味噌" />
      </label>
      <label className="field-label">工夫やエピソード <small>任意</small>
        <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="例：残った焼き鳥をのせてみた" />
      </label>
      <p className="auto-date">{entry.shared ? "投稿はこのブラウザー内だけで共有されます。" : entry.id ? entry.date + " の記録" : "日付は自動で記録。共有は保存後に選べます。"}</p>
      {error && <p className="entry-error" role="alert">{error}</p>}
      <button className="primary-button full-button" disabled={busy || needsPhoto || !named} onClick={submit}>
        {busy ? "処理中…" : needsPhoto ? "写真を選んでください" : !named ? "名前を入力してください" : entry.id ? "変更を保存する" : entry.shared ? "アルバムに保存して投稿" : "アルバムに保存する"}
      </button>
    </fieldset>
  </main>;
}
