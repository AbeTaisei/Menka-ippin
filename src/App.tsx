import { CSSProperties, ChangeEvent, ReactNode, useEffect, useRef, useState } from "react";

type Screen = "title" | "soloHome" | "supreme" | "supremeEdit" | "supremePrototype" | "supremeCompare" | "supremeHistory" | "goal" | "workshop" | "masters" | "task" | "register" | "complete" | "review" | "records" | "compare" | "quickCreate" | "quickAlbum" | "training" | "trainingDetail" | "trainingSubmit" | "trainingResult" | "trainingRecords" | "family" | "familyDetail" | "group";
type MasterId = "hana" | "gen" | "maki";
type Person = "tomoko" | "kenta";
type Flavor = "塩" | "醤油" | "味噌" | "豚骨" | "鶏白湯" | "魚介" | "その他";
type Category = "一般部門" | "カップラーメン部門";

type SoloRecord = {
  id: string;
  title: string;
  image: string;
  flavor: Flavor;
  category: Category;
  note: string;
  date: string;
  master: MasterId;
  choice: string;
  reflection?: string;
  review: string;
  standard?: boolean;
  shared?: boolean;
  goal?: string;
  soup?: string;
  noodle?: string;
  toppings?: string[];
  score?: number;
  materials?: string;
  amounts?: string;
  method?: string;
  impression?: string;
  improvement?: string;
  freeform?: boolean;
};

type SupremeCup = {
  id: string;
  generation: number;
  title: string;
  image: string;
  date: string;
  soup: string;
  noodle: string;
  chashu: string;
  ingredients: string;
  toppings: string;
  condiments: string;
  aromaticOil: string;
  finish: string;
  commitment: string;
  reason: string;
};

type SupremePrototype = SupremeCup & {
  reflection: string;
  baseId: string;
};

type FamilyDish = {
  id: string;
  title: string;
  image: string;
  flavor: Flavor;
  category: Category;
  note: string;
  maker: Person;
  date: string;
  sourceId?: string;
  location?: string;
  registeredAt?: string;
  kind?: "prototype" | "signature";
  score?: number;
  reactions?: Record<string, Person[]>;
  supreme?: SupremeCup;
};

type Draft = {
  id?: string;
  master: MasterId;
  choice: string;
  photo: string;
  title: string;
  flavor: Flavor;
  category: Category;
  note: string;
  reflection: string;
  goal: string;
  soup: string;
  noodle: string;
  toppings: string[];
  location: string;
  score?: number;
  targetSoup: string;
  targetTraits: string[];
  priorities: string[];
  otherTrait: string;
  materials: string;
  amounts: string;
  method: string;
  impression: string;
  improvement: string;
  freeform?: boolean;
};

type FamilyGroup = { name: string; code: string; joined: boolean };
type GoalPlan = { id: string; name: string; soup: string; traits: string[]; priorities: string[]; otherTrait: string };
type QuickRamen = { id: string; title: string; image: string; note: string; date: string; shared?: boolean };
type PendingShare = { kind: "quick" | "solo"; id: string } | null;

type Difficulty = "初級" | "中級" | "上級";
type TrainingChallenge = {
  id: string;
  title: string;
  image: string;
  master: MasterId;
  difficulty: Difficulty;
  ingredients: string[];
  focus: string;
  message: string;
  hints: string[];
};
type TrainingAttempt = {
  id: string;
  challengeId: string;
  image: string;
  ingredients: string;
  effort: string;
  impression: string;
  score: number;
  date: string;
  review: string;
  good: string;
  next: string;
  shared?: boolean;
};
type TrainingDraft = { challengeId: string; photo: string; ingredients: string; effort: string; impression: string; hintCount: number };

// User-selected images are kept in React state only.  Never put their Data URLs
// in browser storage, so leaving the site removes them from the prototype.
const isUploadedImage = (value: unknown): value is string => typeof value === "string" && value.startsWith("data:image/");
const stripUploadedImages = <T,>(value: T): T => {
  if (isUploadedImage(value)) return "" as T;
  if (Array.isArray(value)) return value.map(stripUploadedImages) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, stripUploadedImages(item)])) as T;
  }
  return value;
};

const masters = {
  hana: {
    name: "ハナ師匠",
    specialty: "盛り付けと器",
    line: "同じねぎでも、置くところで顔が変わるよ。見比べてみる？",
    challenge: "同じねぎの、置き方を変えてみる",
    color: "#304b5a",
  },
  gen: {
    name: "源さん",
    specialty: "味と香り",
    line: "ひと口目と、途中から。今日は二つの食べ方を試してみようか",
    challenge: "薬味を少し残して、途中から足してみよう",
    color: "#69513d",
  },
  maki: {
    name: "マキ師匠",
    specialty: "身近な食材のアレンジ",
    line: "買い物なしで一杯いこう。冷蔵庫に、ちょっと残ってるものある？",
    challenge: "家にあるもの一つで、いつもの一杯を変えてみよう",
    color: "#735342",
  },
} satisfies Record<MasterId, { name: string; specialty: string; line: string; challenge: string; color: string }>;

const initialFamily: FamilyDish[] = [
  { id: "egg", title: "夜更かしたまご", image: "/images/yofukashi-tamago.png", flavor: "醤油", category: "カップラーメン部門", note: "溶き卵を加えた夜食", maker: "kenta", date: "昨夜", registeredAt: "5月24日 23:18", kind: "prototype", reactions: { "食べてみたい！": ["tomoko"] } },
  { id: "sudachi", title: "すだち香る塩ラーメン", image: "/images/sudachi-ramen.png", flavor: "塩", category: "一般部門", note: "徳島のすだちを添えた一杯", maker: "tomoko", date: "5月21日", registeredAt: "5月21日 12:40", kind: "signature", score: 90, reactions: { "個人的に好き！": ["kenta"], "至高候補！": ["kenta"] } },
  { id: "yakitori", title: "昨日の焼き鳥しょうゆ", image: "/images/yakitori-ramen.jpg", flavor: "醤油", category: "一般部門", note: "残った焼き鳥を使った一杯", maker: "tomoko", date: "5月18日", registeredAt: "5月18日 19:22", kind: "prototype", reactions: { "これはうまそう！": ["kenta"] } },
];

const emptyDraft: Draft = { master: "hana", choice: "", photo: "", title: "", flavor: "塩", category: "カップラーメン部門", note: "", reflection: "", goal: "", soup: "", noodle: "", toppings: [], location: "", targetSoup: "", targetTraits: [], priorities: [], otherTrait: "", materials: "", amounts: "", method: "", impression: "", improvement: "" };
const initialSupremeCup: SupremeCup = {
  id: "supreme-demo-1",
  generation: 1,
  title: "いつものすだち塩ラーメン",
  image: "/images/sudachi-ramen.png",
  date: "5月24日",
  soup: "あっさり鶏だし塩",
  noodle: "細めのストレート麺・かため",
  chashu: "なし",
  ingredients: "半熟卵・メンマ",
  toppings: "焼きのり1枚",
  condiments: "刻みねぎ・薄切りすだち3枚",
  aromaticOil: "なし",
  finish: "白ごま",
  commitment: "最後までさっぱり食べられること",
  reason: "まずは、いつも好きで作っている一杯から",
};
const emptySupremeCup: SupremeCup = {
  id: "",
  generation: 1,
  title: "",
  image: "",
  date: "",
  soup: "",
  noodle: "",
  chashu: "",
  ingredients: "",
  toppings: "",
  condiments: "",
  aromaticOil: "",
  finish: "",
  commitment: "",
  reason: "",
};
const flavorFromSoup = (soup: string, fallback: Flavor = "その他"): Flavor =>
  ["塩", "醤油", "味噌", "豚骨", "鶏白湯", "魚介", "その他"].includes(soup) ? soup as Flavor : fallback;
const flavorForSupreme = (soup: string): Flavor =>
  (["塩", "醤油", "味噌", "豚骨", "鶏白湯", "魚介"] as Flavor[]).find((item) => soup.includes(item)) ?? "その他";
const normalizeDraft = (value: Partial<Draft>): Draft => {
  const merged = { ...emptyDraft, ...value };
  const targetSoup = merged.targetSoup || merged.soup;
  return {
    ...merged,
    targetSoup,
    soup: targetSoup,
    flavor: targetSoup ? flavorFromSoup(targetSoup, merged.flavor) : merged.flavor,
  };
};
const emptyQuickRamen: QuickRamen = { id: "", title: "", image: "", note: "", date: "" };
const personName = (person: Person) => person === "tomoko" ? "智子" : "健太";
const reactionLabels = ["食べてみたい！", "これはうまそう！", "個人的に好き！", "至高候補！"] as const;
type ReactionLabel = typeof reactionLabels[number];

function ReactionIllustration({ label }: { label: ReactionLabel }) {
  const kind = label === "食べてみたい！" ? "want" : label === "これはうまそう！" ? "delicious" : label === "個人的に好き！" ? "favorite" : "supreme";
  return <span className={`reaction-illustration ${kind}`} aria-hidden="true">
    <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="28" cy="29" r="18" />
      {kind === "want" && <><circle cx="22" cy="25" r="1.5" fill="currentColor" /><circle cx="34" cy="25" r="1.5" fill="currentColor" /><path d="M21 34c4 4 10 4 14 0M39 12l5-5M43 17l7-1" /></>}
      {kind === "delicious" && <><path d="M19 25c2-3 5-3 7 0M30 25c2-3 5-3 7 0M21 33c4 5 10 5 14 0M45 9v8M41 13h8" /></>}
      {kind === "favorite" && <><path d="M20 24c2-3 5-3 7 0M29 24c2-3 5-3 7 0M23 33c3 2 7 2 10 0" /><path d="M39 12c3-5 10 0 4 6l-4 4-4-4c-6-6 1-11 4-6Z" fill="currentColor" stroke="none" /></>}
      {kind === "supreme" && <><circle cx="22" cy="27" r="1.5" fill="currentColor" /><circle cx="34" cy="27" r="1.5" fill="currentColor" /><path d="M22 35c4 3 8 3 12 0M18 13l4-6 6 5 6-5 4 6-3 5H21l-3-5Z" /></>}
    </svg>
  </span>;
}
const trainingChallenges: TrainingChallenge[] = [
  { id: "sudachi", title: "すだち香る塩ラーメン", image: "/images/sudachi-ramen.png", master: "gen", difficulty: "初級", ingredients: ["塩ラーメン", "すだち", "ねぎ"], focus: "すだちの薄さと重なり、ねぎとの彩り", message: "すだちの爽やかさを生かした一杯だ。どうすればこの見た目に近づけるか、考えてみよう！", hints: ["すだちは薄く切って少しずつ重ねると、見本に近づくぞ", "香りは写真では分からない。食べたときに自分の言葉で確かめよう", "すだちがなければ、レモンでも気軽に試せるよ"] },
  { id: "sesame", title: "香ばしいごま油ねぎラーメン", image: "/images/negi-yoseru.png", master: "hana", difficulty: "初級", ingredients: ["カップラーメン", "刻みねぎ", "ごま油"], focus: "ねぎを片側に寄せた余白のある盛り付け", message: "ねぎをどこに置くかで、一杯の顔が変わるよ。見本の余白にも注目してね。", hints: ["ねぎは水気を切ってから、片側にふんわり寄せてみよう", "ごま油は少量から。香りの変化は食べた本人が確かめてね", "白ごまを少し加えると、見た目のリズムが生まれるよ"] },
  { id: "yakitori", title: "焼き鳥しょうゆラーメン", image: "/images/yakitori-ramen.jpg", master: "maki", difficulty: "初級", ingredients: ["しょうゆラーメン", "焼き鳥", "ねぎ"], focus: "身近な惣菜を主役に見せる配置", message: "昨日の一本だって立派な主役。家にあるもので、見本のまとまりを再現してみよう。", hints: ["焼き鳥は串から外し、向きをそろえると盛り付けやすいよ", "たれは最初から全部入れず、味を見ながら使おう", "焼き鳥がなければ、蒸し鶏やハムでも試せるよ"] },
  { id: "egg-miso", title: "半熟卵の濃厚味噌ラーメン", image: "/images/yofukashi-tamago.png", master: "gen", difficulty: "中級", ingredients: ["味噌ラーメン", "半熟卵", "ねぎ"], focus: "卵の断面と濃いスープの対比", message: "卵の断面をきれいに見せると、濃厚な一杯の中心が決まるぞ。", hints: ["卵は糸を使って切ると断面を整えやすいぞ", "味の濃さは見た目では判断できないから、少しずつ調整しよう", "卵は食べる直前にそっと置こう"] },
  { id: "corn", title: "バター香るコーンラーメン", image: "/images/vegetable-ramen.jpg", master: "maki", difficulty: "中級", ingredients: ["味噌ラーメン", "コーン", "バター"], focus: "黄色い具材を中央にまとめる構成", message: "冷凍コーンでも大丈夫。身近な材料を、食べたくなる色にまとめよう。", hints: ["コーンは中央に高さを出すと主役に見えるよ", "バターは写真を撮る直前に置くと形が残りやすいよ", "コーンがなければ、細切りの黄パプリカも使えるね"] },
  { id: "spicy", title: "ピリ辛肉味噌ラーメン", image: "/images/negi-chirasu.png", master: "gen", difficulty: "中級", ingredients: ["味噌ラーメン", "肉味噌", "ねぎ"], focus: "肉味噌を中心にした高さと色のまとまり", message: "辛さは自分の好みでいい。見本の高さと色の組み合わせを観察してみよう。", hints: ["肉味噌は中央に小さな山を作るように置こう", "辛さは写真では分からない。無理せず少量から試そう", "最後にねぎを添えると色が引き締まるぞ"] },
  { id: "chashu", title: "自家製チャーシューしょうゆラーメン", image: "/images/yakitori-ramen.jpg", master: "gen", difficulty: "上級", ingredients: ["しょうゆラーメン", "チャーシュー", "ねぎ"], focus: "肉の厚みをそろえた扇形の盛り付け", message: "切る厚みと並べる向きまで意識して、一杯の迫力を作ってみよう。", hints: ["チャーシューの厚みをそろえると並びが整うぞ", "煮汁の味は少しずつ調整しよう", "中心を少し重ねると扇形を作りやすい"] },
  { id: "tanmen", title: "彩り豊かな野菜タンメン", image: "/images/vegetable-ramen.jpg", master: "hana", difficulty: "上級", ingredients: ["塩ラーメン", "季節の野菜", "きくらげ"], focus: "色の異なる野菜を重ねた立体感", message: "色と高さを意識して、どこから見ても楽しい野菜の山を作ろう。", hints: ["同じ色が隣り合わないように盛ると華やかになるよ", "火の通りにくい野菜から順に調理しよう", "器のふちを少し見せると、山盛りでも整って見えるよ"] },
  { id: "aroma", title: "特製香味油のラーメン", image: "/images/sudachi-ramen.png", master: "maki", difficulty: "上級", ingredients: ["しょうゆラーメン", "香味油", "香味野菜"], focus: "透明な油の輪と薬味の細かな配置", message: "香味油は少しずつ。見た目と、自分で確かめた食後の印象を両方残そう。", hints: ["油は小さなスプーンで数か所に落としてみよう", "香りは写真だけでは分からないから、食後の感想を残そう", "焦がしねぎの油なら身近な材料でも作れるよ"] },
];
const initialTrainingAttempts: TrainingAttempt[] = [
  { id: "demo-training-1", challengeId: "sesame", image: "/images/negi-yoseru.png", ingredients: "カップラーメン、刻みねぎ、ごま油", effort: "ねぎを片側に寄せた", impression: "いつもの一杯より見た目がまとまった", score: 82, date: "5月12日", review: "ねぎを寄せた構図が見本に近いね。香りの感じ方は、あなたの感想として大切に残そう。", good: "ねぎの位置と器の余白", next: "ねぎの高さをもう少しそろえる" },
  { id: "demo-training-2", challengeId: "yakitori", image: "/images/yakitori-ramen.jpg", ingredients: "しょうゆラーメン、焼き鳥、ねぎ", effort: "焼き鳥の向きをそろえた", impression: "残りものでも満足できた", score: 84, date: "5月19日", review: "焼き鳥の向きがそろって、主役がよく見える一杯だね。味は写真から決めず、あなたの感想を記録したよ。", good: "焼き鳥を見やすく並べたこと", next: "ねぎを細かく切って彩りを整える" },
];
const emptyTrainingDraft: TrainingDraft = { challengeId: "", photo: "", ingredients: "", effort: "", impression: "", hintCount: 0 };

function Icon({ name, size = 22 }: { name: "back" | "camera" | "book" | "bowl" | "family" | "note" | "user" | "sparkle"; size?: number }) {
  const paths: Record<typeof name, ReactNode> = {
    back: <path d="m15 18-6-6 6-6" />,
    camera: <><path d="M4 7h3l2-3h6l2 3h3v12H4z" /><circle cx="12" cy="13" r="4" /></>,
    book: <><path d="M4 4h6a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H4z" /><path d="M20 4h-4a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h4z" /></>,
    bowl: <><path d="M3 10h18c-.7 6-4 9-9 9s-8.3-3-9-9Z" /><path d="M8 22h8M7 6c0-2 2-2 2-4M12 6c0-2 2-2 2-4" /></>,
    family: <><circle cx="8" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M2 20a6 6 0 0 1 12 0M13 20a5 5 0 0 1 9 0" /></>,
    note: <><path d="M5 3h14v18H5z" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    sparkle: <><path d="m12 3 1.4 4.6L18 9l-4.6 1.4L12 15l-1.4-4.6L6 9l4.6-1.4z" /><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function MasterPortrait({ id, small = false }: { id: MasterId; small?: boolean }) {
  return <div className={`master-art ${id} ${small ? "small" : ""}`} aria-label={`${masters[id].name}の似顔絵`}>
    <span className="hair" /><span className="face" /><span className="eye left" /><span className="eye right" />
    {id === "gen" && <><span className="glasses left" /><span className="glasses right" /></>}
    <span className="body" /><span className="tool" />
  </div>;
}

function Meta({ flavor, category }: { flavor: Flavor; category: Category }) {
  return <div className="bowl-meta"><span>{flavor}</span><span>{category}</span></div>;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("title");
  const [person, setPerson] = useState<Person>("tomoko");
  const [soloRecords, setSoloRecords] = useState<SoloRecord[]>([]);
  const [familyDishes, setFamilyDishes] = useState<FamilyDish[]>(initialFamily);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [savedDrafts, setSavedDrafts] = useState<Draft[]>([]);
  const [goals, setGoals] = useState<string[]>([]);
  const [goalPlans, setGoalPlans] = useState<GoalPlan[]>([]);
  const [learnedTips, setLearnedTips] = useState<string[]>([]);
  const [quickRamens, setQuickRamens] = useState<QuickRamen[]>([]);
  const [quickDraft, setQuickDraft] = useState<QuickRamen>(emptyQuickRamen);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialActive, setTutorialActive] = useState(false);
  const [tutorialTarget, setTutorialTarget] = useState({ top: 0, left: 0, width: 0, height: 0, tooltipTop: 0, tooltipLeft: 0, tooltipWidth: 0 });
  const [trainingAttempts, setTrainingAttempts] = useState<TrainingAttempt[]>(initialTrainingAttempts);
  const [trainingDraft, setTrainingDraft] = useState<TrainingDraft>(emptyTrainingDraft);
  const [selectedTrainingId, setSelectedTrainingId] = useState("sudachi");
  const [supremeCups, setSupremeCups] = useState<SupremeCup[]>([initialSupremeCup]);
  const [currentSupremeId, setCurrentSupremeId] = useState(initialSupremeCup.id);
  const [supremeForm, setSupremeForm] = useState<SupremeCup>(initialSupremeCup);
  const [supremePrototype, setSupremePrototype] = useState<SupremePrototype | null>(null);
  const [supremeTrials, setSupremeTrials] = useState<SupremePrototype[]>([]);
  const [nextSupremeIdeas, setNextSupremeIdeas] = useState<string[]>([]);
  const [rememberedTips, setRememberedTips] = useState<string[]>([]);
  const [shareUpdatePrompt, setShareUpdatePrompt] = useState(false);
  const [historyDetailId, setHistoryDetailId] = useState("");
  const [pendingShare, setPendingShare] = useState<PendingShare>(null);
  const [group, setGroup] = useState<FamilyGroup>({ name: "山岡家の麺仲間", code: "MENKA-4721", joined: true });
  const [groupName, setGroupName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [inviteCopied, setInviteCopied] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [otherIngredient, setOtherIngredient] = useState("");
  const cameraInput = useRef<HTMLInputElement>(null);
  const albumInput = useRef<HTMLInputElement>(null);
  const trainingCameraInput = useRef<HTMLInputElement>(null);
  const trainingAlbumInput = useRef<HTMLInputElement>(null);
  const quickCameraInput = useRef<HTMLInputElement>(null);
  const quickAlbumInput = useRef<HTMLInputElement>(null);
  const supremePhotoInput = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const tutorialTargets = useRef<Array<HTMLButtonElement | null>>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem("menka-tutorial-completed") !== "yes") {
        setScreen("soloHome");
        setTutorialActive(true);
      }
      const saved = localStorage.getItem("menka-experience-v4");
      if (saved) {
        const data = stripUploadedImages(JSON.parse(saved));
        setSoloRecords(data.soloRecords ?? []);
        setFamilyDishes(data.familyDishes ?? initialFamily);
        setDraft(normalizeDraft(data.draft ?? {}));
        setSavedDrafts((data.savedDrafts ?? []).map((item: Draft) => normalizeDraft(item)));
        setGoals(data.goals ?? []);
        setGoalPlans(data.goalPlans ?? []);
        setLearnedTips(data.learnedTips ?? []);
        setQuickRamens(data.quickRamens ?? []);
        setTrainingAttempts(data.trainingAttempts ?? initialTrainingAttempts);
        setTrainingDraft({ ...emptyTrainingDraft, ...(data.trainingDraft ?? {}) });
        const storedSupremeCups = data.supremeCups ?? [initialSupremeCup];
        setSupremeCups(storedSupremeCups);
        setCurrentSupremeId(data.currentSupremeId ?? storedSupremeCups[storedSupremeCups.length - 1]?.id ?? initialSupremeCup.id);
        setSupremeTrials(data.supremeTrials ?? []);
        setNextSupremeIdeas(data.nextSupremeIdeas ?? []);
        setRememberedTips(data.rememberedTips ?? []);
        setGroup(data.group ?? { name: "山岡家の麺仲間", code: "MENKA-4721", joined: true });
      }
    } catch {
      // The prototype can still start from its exhibition data.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!tutorialActive || screen !== "soloHome") return;
    const updateTarget = () => {
      const target = tutorialTargets.current[tutorialStep];
      const phone = phoneRef.current;
      if (!target || !phone) return;
      const rect = target.getBoundingClientRect();
      const phoneRect = phone.getBoundingClientRect();
      const tooltipHeight = 190;
      const roomBelow = window.innerHeight - rect.bottom;
      setTutorialTarget({
        top: rect.top - 6,
        left: rect.left - 6,
        width: rect.width + 12,
        height: rect.height + 12,
        tooltipTop: roomBelow >= tooltipHeight + 20 ? rect.bottom + 14 : Math.max(16, rect.top - tooltipHeight),
        tooltipLeft: phoneRect.left + 18,
        tooltipWidth: phoneRect.width - 36,
      });
    };
    updateTarget();
    window.addEventListener("resize", updateTarget);
    return () => window.removeEventListener("resize", updateTarget);
  }, [screen, tutorialActive, tutorialStep]);

  useEffect(() => {
    if (hydrated) {
      const experience = stripUploadedImages({ soloRecords, familyDishes, draft, savedDrafts, goals, goalPlans, learnedTips, quickRamens, trainingAttempts, trainingDraft, supremeCups, currentSupremeId, supremeTrials, nextSupremeIdeas, rememberedTips, group });
      localStorage.setItem("menka-experience-v4", JSON.stringify(experience));
    }
  }, [hydrated, soloRecords, familyDishes, draft, savedDrafts, goals, goalPlans, learnedTips, quickRamens, trainingAttempts, trainingDraft, supremeCups, currentSupremeId, supremeTrials, nextSupremeIdeas, rememberedTips, group]);

  useEffect(() => {
    const clearUploadedImagesOnLeave = () => {
      // This also cleans up data saved by an older version of the prototype.
      const saved = localStorage.getItem("menka-experience-v4");
      if (saved) {
        try {
          localStorage.setItem("menka-experience-v4", JSON.stringify(stripUploadedImages(JSON.parse(saved))));
        } catch {
          localStorage.removeItem("menka-experience-v4");
        }
      }
      setDraft((current) => ({ ...current, photo: "" }));
      setSavedDrafts((current) => current.map((item) => ({ ...item, photo: "" })));
      setSoloRecords((current) => stripUploadedImages(current));
      setFamilyDishes((current) => stripUploadedImages(current));
      setQuickRamens((current) => stripUploadedImages(current));
      setTrainingAttempts((current) => stripUploadedImages(current));
      setTrainingDraft((current) => ({ ...current, photo: "" }));
      setSupremeCups((current) => stripUploadedImages(current));
      setSupremeForm((current) => ({ ...current, image: "" }));
      setSupremePrototype((current) => current ? { ...current, image: "" } : current);
      setSupremeTrials((current) => stripUploadedImages(current));
      setQuickDraft((current) => ({ ...current, image: "" }));
    };
    window.addEventListener("pagehide", clearUploadedImagesOnLeave);
    return () => window.removeEventListener("pagehide", clearUploadedImagesOnLeave);
  }, []);

  const currentMaster = masters[draft.master];
  const selectedSolo = soloRecords.find((record) => record.id === selectedId);
  const selectedFamily = familyDishes.find((dish) => dish.id === selectedId);
  const latestSolo = soloRecords[0];
  const selectedTraining = trainingChallenges.find((item) => item.id === selectedTrainingId) ?? trainingChallenges[0];
  const latestTrainingAttempt = trainingAttempts.find((item) => item.challengeId === selectedTrainingId);
  const currentSupreme = supremeCups.find((item) => item.id === currentSupremeId) ?? supremeCups[supremeCups.length - 1];
  const trainingLearning = selectedTraining.id === "sesame"
    ? { label: "香味油", current: currentSupreme?.aromaticOil || "なし", trial: "ごま油をひとたらし", tip: "ごま油を最後に加えることで、香ばしさを楽しめる。", message: "この香りが気に入ったなら、いつもの一杯にも取り入れてみないか？" }
    : { label: "今回の工夫", current: "まだ取り入れていない", trial: selectedTraining.focus, tip: selectedTraining.hints[0], message: "気に入った工夫だけ、次の一杯で試してみよう。" };
  const rankIndex = Math.min(4, Math.floor(trainingAttempts.length / 3));
  const ranks = ["入門", "見習い", "一人前", "熟練", "達人"];
  const nextRankAt = rankIndex >= 4 ? trainingAttempts.length : (rankIndex + 1) * 3;
  const rankStart = rankIndex * 3;
  const rankProgress = rankIndex >= 4 ? 100 : ((trainingAttempts.length - rankStart) / (nextRankAt - rankStart)) * 100;

  const goBack = () => {
    const map: Partial<Record<Screen, Screen>> = {
      soloHome: "title", supreme: "soloHome", supremeEdit: "supreme", supremePrototype: "supreme", supremeCompare: "supremePrototype", supremeHistory: "supreme", goal: "soloHome", workshop: "soloHome", masters: "soloHome", task: !draft.choice ? "family" : draft.freeform ? "workshop" : "masters", register: "task", complete: "register", review: "records",
      records: "soloHome", compare: "review", family: "soloHome",
      familyDetail: "family", group: "family",
      training: "soloHome", trainingDetail: "training", trainingSubmit: "trainingDetail", trainingResult: "training", trainingRecords: "training",
      quickCreate: "soloHome", quickAlbum: "soloHome",
    };
    setScreen(map[screen] ?? "soloHome");
  };

  const Header = ({ title, family = false, action }: { title: string; family?: boolean; action?: ReactNode }) => (
    <header className={family ? "topbar family-topbar" : "topbar"}>
      <button className={family ? "icon-button family-header-back" : "icon-button"} onClick={goBack} aria-label="戻る"><Icon name="back" />{family && <span>戻る</span>}</button>
      <div className="header-title"><small>{family ? "みんなモード" : "一人モード"}</small><strong>{title}</strong></div>
      {action ?? <div className="header-spacer" />}
    </header>
  );

  const openSolo = () => {
    setScreen("soloHome");
    if (!draft.choice && latestSolo) setDraft((d) => ({ ...d, master: latestSolo.master }));
  };

  const startChoice = (master: MasterId, choice: string) => {
    setDraft((current) => ({ ...current, master, choice }));
    setScreen("task");
    window.scrollTo({ top: 0 });
  };

  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setDraft((d) => ({ ...d, photo: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const chooseTrainingFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setTrainingDraft((current) => ({ ...current, photo: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const chooseQuickFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setQuickDraft((current) => ({ ...current, image: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const chooseSupremeFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setSupremeForm((current) => ({ ...current, image: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const openSupremeEditor = (prototype = false) => {
    const base = currentSupreme ?? emptySupremeCup;
    setSupremeForm({ ...base, id: prototype ? `prototype-${Date.now()}` : base.id });
    if (prototype) {
      setSupremePrototype({ ...base, id: `prototype-${Date.now()}`, baseId: base.id, reflection: "", generation: base.generation });
      setScreen("supremePrototype");
    } else {
      setScreen("supremeEdit");
    }
    window.scrollTo({ top: 0 });
  };

  const saveSupremeProfile = () => {
    if (!supremeForm.title.trim() || !supremeForm.image) return;
    const next = {
      ...supremeForm,
      id: supremeForm.id || `supreme-${Date.now()}`,
      title: supremeForm.title.trim(),
      date: supremeForm.date || "今日",
    };
    setSupremeCups((current) => current.some((item) => item.id === next.id) ? current.map((item) => item.id === next.id ? next : item) : [...current, next]);
    setCurrentSupremeId(next.id);
    setScreen("supreme");
  };

  const saveSupremePrototype = () => {
    if (!supremePrototype || !supremeForm.title.trim() || !supremeForm.image) return;
    const next = {
      ...supremePrototype,
      ...supremeForm,
      title: supremeForm.title.trim(),
      date: "今日",
      baseId: supremePrototype.baseId,
      reflection: supremePrototype.reflection.trim(),
    };
    setSupremePrototype(next);
    setSupremeTrials((current) => [next, ...current.filter((item) => item.id !== next.id)]);
    setScreen("supremeCompare");
    window.scrollTo({ top: 0 });
  };

  const promoteSupremePrototype = () => {
    if (!supremePrototype) return;
    const next: SupremeCup = {
      ...supremePrototype,
      id: `supreme-${Date.now()}`,
      generation: Math.max(0, ...supremeCups.map((item) => item.generation)) + 1,
      reason: supremePrototype.reflection || "試作を食べ比べて、今の好みに近いと感じたため",
      date: "今日",
    };
    delete (next as Partial<SupremePrototype>).reflection;
    delete (next as Partial<SupremePrototype>).baseId;
    setSupremeCups((current) => [...current, next]);
    setCurrentSupremeId(next.id);
    setNextSupremeIdeas((current) => current.filter((item) => !next.aromaticOil.includes("ごま油") || !item.includes("ごま油")));
    setShareUpdatePrompt(familyDishes.some((dish) => dish.sourceId === "supreme-current"));
    setScreen("supreme");
    window.scrollTo({ top: 0 });
  };

  const shareCurrentSupreme = () => {
    if (!currentSupreme) return;
    const dish: FamilyDish = {
      id: familyDishes.find((item) => item.sourceId === "supreme-current")?.id ?? `supreme-share-${Date.now()}`,
      sourceId: "supreme-current",
      title: currentSupreme.title,
      image: currentSupreme.image,
      flavor: flavorForSupreme(currentSupreme.soup),
      category: "一般部門",
      note: currentSupreme.commitment,
      maker: person,
      date: "今日",
      registeredAt: "今日",
      kind: "signature",
      reactions: familyDishes.find((item) => item.sourceId === "supreme-current")?.reactions ?? {},
      supreme: currentSupreme,
    };
    setFamilyDishes((current) => current.some((item) => item.sourceId === "supreme-current")
      ? current.map((item) => item.sourceId === "supreme-current" ? dish : item)
      : [dish, ...current]);
    setShareUpdatePrompt(false);
  };

  const saveTrainingIdea = (tryNext: boolean) => {
    if (tryNext) {
      setNextSupremeIdeas((current) => current.includes(trainingLearning.tip) ? current : [trainingLearning.tip, ...current]);
    } else {
      setRememberedTips((current) => current.includes(trainingLearning.tip) ? current : [trainingLearning.tip, ...current]);
    }
    setScreen("supreme");
  };

  const finishTutorial = () => {
    localStorage.setItem("menka-tutorial-completed", "yes");
    setTutorialStep(0);
    setTutorialActive(false);
  };

  const startTutorial = () => {
    setTutorialStep(0);
    setTutorialActive(true);
  };

  const upsertQuickShare = (item: QuickRamen) => {
    const sourceId = `quick:${item.id}`;
    setFamilyDishes((current) => {
      const existing = current.find((dish) => dish.sourceId === sourceId);
      const dish: FamilyDish = {
        id: existing?.id ?? `family-${sourceId}`,
        sourceId,
        title: item.title,
        image: item.image,
        flavor: existing?.flavor ?? "その他",
        category: existing?.category ?? "一般部門",
        note: item.note,
        maker: existing?.maker ?? person,
        date: item.date,
        registeredAt: item.date,
        kind: "prototype",
        reactions: existing?.reactions ?? {},
      };
      return existing ? current.map((record) => record.sourceId === sourceId ? dish : record) : [dish, ...current];
    });
    setQuickRamens((current) => current.map((record) => record.id === item.id ? { ...record, shared: true } : record));
  };

  const saveQuickRamen = () => {
    if (!quickDraft.image || !quickDraft.title.trim()) return;
    const item = { ...quickDraft, id: quickDraft.id || `quick-${Date.now()}`, title: quickDraft.title.trim(), note: quickDraft.note.trim(), date: quickDraft.date || new Date().toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" }) };
    setQuickRamens((current) => [item, ...current.filter((record) => record.id !== item.id)]);
    if (item.shared) upsertQuickShare(item);
    else setPendingShare({ kind: "quick", id: item.id });
    setQuickDraft(emptyQuickRamen);
    setScreen("quickAlbum");
  };

  const applyGoalPlan = (plan: GoalPlan) => {
    setDraft((current) => ({ ...current, goal: plan.name, targetSoup: plan.soup, soup: plan.soup, flavor: flavorFromSoup(plan.soup, current.flavor), targetTraits: plan.traits, priorities: plan.priorities, otherTrait: plan.otherTrait }));
  };

  const startTraining = (challenge: TrainingChallenge) => {
    setSelectedTrainingId(challenge.id);
    setTrainingDraft({ ...emptyTrainingDraft, challengeId: challenge.id, ingredients: challenge.ingredients.join("、") });
    setScreen("trainingDetail");
    window.scrollTo({ top: 0 });
  };

  const submitTraining = () => {
    if (!trainingDraft.photo || !trainingDraft.ingredients.trim()) return;
    const matchedIngredients = selectedTraining.ingredients.filter((item) => trainingDraft.ingredients.includes(item)).length;
    const score = Math.min(94, 78 + matchedIngredients * 3 + (trainingDraft.effort.trim() ? 2 : 0));
    const attempt: TrainingAttempt = {
      id: `training-${Date.now()}`,
      challengeId: selectedTraining.id,
      image: trainingDraft.photo,
      ingredients: trainingDraft.ingredients.trim(),
      effort: trainingDraft.effort.trim(),
      impression: trainingDraft.impression.trim(),
      score,
      date: "今日",
      review: "この点数は入力内容から算出した参考値です。写真・調理の出来・味・香りは採点していません。",
      good: selectedTraining.focus,
      next: selectedTraining.hints[0].replace(/[。ぞよね]$/, ""),
    };
    setTrainingAttempts((current) => [attempt, ...current]);
    setScreen("trainingResult");
    window.scrollTo({ top: 0 });
  };

  const applyTrainingTip = () => {
    const tip = latestTrainingAttempt?.next || selectedTraining.focus;
    setLearnedTips((current) => current.includes(tip) ? current : [tip, ...current]);
    setDraft((current) => ({ ...current, note: current.note ? `${current.note}\n次に試したい：${tip}` : `次に試したい：${tip}` }));
    setScreen("soloHome");
  };

  const shareTraining = () => {
    if (!latestTrainingAttempt || latestTrainingAttempt.shared) return;
    const dish: FamilyDish = {
      id: `training-share-${latestTrainingAttempt.id}`,
      sourceId: `training:${latestTrainingAttempt.id}`,
      title: selectedTraining.title,
      image: latestTrainingAttempt.image,
      flavor: selectedTraining.title.includes("塩") || selectedTraining.title.includes("タンメン") ? "塩" : selectedTraining.title.includes("味噌") ? "味噌" : "醤油",
      category: selectedTraining.difficulty === "初級" ? "カップラーメン部門" : "一般部門",
      note: latestTrainingAttempt.effort || `修行で${selectedTraining.focus}に挑戦`,
      maker: person,
      date: "今日",
      registeredAt: "今日",
      kind: "prototype",
      score: latestTrainingAttempt.score,
      reactions: {},
    };
    setFamilyDishes((current) => [dish, ...current]);
    setTrainingAttempts((current) => current.map((item) => item.id === latestTrainingAttempt.id ? { ...item, shared: true } : item));
  };

  const useSample = () => {
    const sample = draft.master === "maki" && draft.choice.includes("焼き鳥") ? "/images/yakitori-ramen.jpg" : draft.master === "hana" && draft.choice.includes("散ら") ? "/images/negi-chirasu.png" : "/images/negi-yoseru.png";
    setDraft((d) => ({ ...d, photo: sample, title: d.master === "maki" ? "昨日の焼き鳥しょうゆ" : "ねぎ山しお", flavor: d.master === "maki" ? "醤油" : "塩", category: "カップラーメン部門" }));
  };

  const reviewForDraft = () => {
    if (draft.freeform) return "決められた項目にしばられず、自分の一杯を写真と言葉で残せたね。次に変えたいところが見つかったら、少しずつ足していこう";
    if (draft.master === "hana") return draft.choice.includes("寄せ") ? "ねぎを端に寄せたから、澄んだスープもよく見えるね" : "ねぎを広げたから、どこから食べても彩りが目に入る一杯になったね";
    if (draft.master === "gen") {
      if (draft.reflection === "食感") return "後から入れたねぎの歯ごたえに気づいたんだね。次は、最初から入れた一杯とも比べてみるかい";
      if (draft.reflection === "香り") return "途中で薬味を足したときの香りを、ちゃんと自分の言葉で見つけたね";
      return "変わらなかったことも立派な気づきだよ。量を変えて、また試してみようか";
    }
    const ingredient = draft.choice.replace("を使ってみる", "");
    return ingredient.includes("焼き鳥") ? "昨日の一本が、今日の主役になったね。これはまた作れそうだ" : `${ingredient}を選んだんだね。買い物なしで、また試せる工夫がひとつ増えたね`;
  };

  const upsertSoloShare = (record: SoloRecord) => {
    setFamilyDishes((current) => {
      const existing = current.find((dish) => dish.sourceId === record.id);
      const dish: FamilyDish = {
        id: existing?.id ?? `shared-${record.id}`,
        sourceId: record.id,
        title: record.title,
        image: record.image,
        flavor: record.flavor,
        category: record.category,
        note: record.note,
        maker: existing?.maker ?? person,
        date: record.date,
        registeredAt: record.date,
        kind: "prototype",
        score: record.score,
        reactions: existing?.reactions ?? {},
      };
      return existing ? current.map((item) => item.sourceId === record.id ? dish : item) : [dish, ...current];
    });
  };

  const saveSolo = () => {
    if (!draft.photo || !draft.title.trim()) return;
    const id = draft.id?.startsWith("solo-") ? draft.id : `solo-${Date.now()}`;
    const existingRecord = soloRecords.find((item) => item.id === id);
    const record: SoloRecord = {
      id, title: draft.title.trim(), image: draft.photo, flavor: flavorFromSoup(draft.targetSoup, draft.flavor), category: draft.category,
      note: draft.note.trim(), date: "今日 14:32", master: draft.master, choice: draft.choice,
      reflection: draft.reflection, review: reviewForDraft(),
      goal: draft.goal, soup: draft.targetSoup, noodle: draft.noodle, toppings: draft.toppings, score: draft.score,
      materials: draft.materials, amounts: draft.amounts, method: draft.method, impression: draft.impression, improvement: draft.improvement,
      freeform: draft.freeform, shared: existingRecord?.shared,
    };
    setSoloRecords((current) => current.some((item) => item.id === id) ? current.map((item) => item.id === id ? { ...record, shared: item.shared, standard: item.standard } : item) : [record, ...current]);
    if (existingRecord?.shared) upsertSoloShare(record);
    else setPendingShare({ kind: "solo", id });
    if (draft.goal.trim()) setGoals((current) => current.includes(draft.goal.trim()) ? current : [...current, draft.goal.trim()]);
    setSavedDrafts((current) => current.filter((item) => item.id !== draft.id));
    setSelectedId(id);
    setDraft(emptyDraft);
    setScreen("review");
    window.scrollTo({ top: 0 });
  };

  const addFamilyDish = () => {
    if (!draft.photo || !draft.title.trim()) return;
    const dish: FamilyDish = {
      id: `family-${Date.now()}`, title: draft.title.trim(), image: draft.photo, flavor: draft.flavor,
      category: draft.category, note: draft.note.trim(), maker: person, date: "今日",
      location: draft.location.trim(), registeredAt: new Date().toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }),
      kind: "prototype", reactions: {},
    };
    setFamilyDishes((current) => [dish, ...current]);
    setSelectedId(dish.id);
    setDraft(emptyDraft);
    setScreen("familyDetail");
  };

  const shareSolo = (record: SoloRecord) => {
    upsertSoloShare(record);
    setSoloRecords((current) => current.map((item) => item.id === record.id ? { ...item, shared: true } : item));
  };

  const saveProgress = () => {
    const saved = { ...draft, id: draft.id ?? `draft-${Date.now()}` };
    setDraft(saved);
    setSavedDrafts((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
    setScreen("soloHome");
  };

  const toggleReaction = (dishId: string, label: string) => {
    setFamilyDishes((current) => current.map((dish) => {
      if (dish.id !== dishId) return dish;
      const reactions = { ...(dish.reactions ?? {}) };
      const people = reactions[label] ?? [];
      reactions[label] = people.includes(person) ? people.filter((item) => item !== person) : [...people, person];
      return { ...dish, reactions };
    }));
  };

  const toggleSignature = (dishId: string) => {
    setFamilyDishes((current) => current.map((dish) => dish.id === dishId ? { ...dish, kind: dish.kind === "signature" ? "prototype" : "signature" } : dish));
  };

  const Title = () => <main className="title-screen">
    <div className="title-sun" /><div className="title-shop"><div className="title-roof"><span /><span /><span /><span /><span /><span /><span /></div><div className="title-noren"><span>麺</span><span>花</span><span>一</span><span>品</span></div></div>
    <div className="title-copy"><small>今日の一杯が、小さな楽しみになる。</small><h1>麺花一品</h1><p>めんかいっぴん</p><div className="title-divider"><span>わたしのラーメン日和</span></div></div>
    <button className="enter-shop-button" onClick={() => setScreen("soloHome")}><span>暖簾をくぐる</span><small>今日の一杯を始めよう</small></button><p className="title-footnote">カップラーメン一杯から、どうぞ。</p><div className="title-counter"><span /><span /><span /><span /><span /></div>
  </main>;

  const SoloHome = () => {
    return <><Header title="自分の一杯を磨く" /><main className="content solo-dashboard">
      <div className="page-intro solo-choice-intro"><small>三つの楽しみ方</small><h1>今日は、どんな楽しみ方をする？</h1><p>気軽に作る、師匠から学ぶ、好きな一杯を育てる。</p></div>
      <div className="solo-mode-list">
        <button ref={(node) => { tutorialTargets.current[0] = node; }} className="solo-mode-card quick" onClick={() => { setQuickDraft(emptyQuickRamen); setScreen("quickCreate"); }}><img src={quickRamens[0]?.image || "/images/yofukashi-tamago.png"} alt="" /><span><small>気軽に記録</small><strong>ラーメンを作成する</strong><p>写真と名前、ひとことで今日の一杯を残す。</p><b>アルバム {quickRamens.length}杯　›</b></span></button>
        <button ref={(node) => { tutorialTargets.current[1] = node; }} className="solo-mode-card training" onClick={() => setScreen("training")}><img src="/images/negi-yoseru.png" alt="" /><span><small>見本から学ぶ</small><strong>師匠との修行</strong><p>ヒントと講評を受けながら、一杯ずつ上達する。</p><b>{ranks[rankIndex]} ・ {trainingAttempts.length}杯に挑戦　›</b></span></button>
        <button ref={(node) => { tutorialTargets.current[2] = node; }} className="solo-mode-card supreme" onClick={() => setScreen("supreme")}><img src={currentSupreme?.image || "/images/sudachi-ramen.png"} alt="" /><span><small>自分の好みを育てる</small><strong>私の一杯</strong><p>理想を目指して、試作と比較を重ねる。</p><b>歴代 {supremeCups.length}杯　›</b></span></button>
      </div>
      <div className="solo-secondary-links tutorial-only"><button onClick={startTutorial}><Icon name="book" /><span><strong>使い方を見る</strong><small>チュートリアルを再確認</small></span></button></div>
    </main></>;
  };

  const TutorialTour = () => {
    const steps = [
      { title: "ラーメンを作成する", copy: <><strong>ラーメンを作りみんなと共有</strong><span>普段ラーメンを食べたときに写真を撮ってみんなと共有しましょう</span></> },
      { title: "師匠との修行", copy: <span>師匠と一緒に指定された目標ラーメンを作っていき、修行ランクを上げていきましょう</span> },
      { title: "私の一杯", copy: <span>あなただけの理想のラーメンを追求しましょう</span> },
      { title: "みんな", copy: <span>みんなの作ったラーメンを見て感想を伝え合いましょう</span> },
    ];
    const step = steps[tutorialStep];
    const spotlightStyle = { top: tutorialTarget.top, left: tutorialTarget.left, width: tutorialTarget.width, height: tutorialTarget.height } as CSSProperties;
    const panelStyle = { top: tutorialTarget.tooltipTop, left: tutorialTarget.tooltipLeft, width: tutorialTarget.tooltipWidth } as CSSProperties;
    return <div className="tutorial-tour" aria-live="polite">
      <div className="tutorial-interaction-blocker" />
      <div className="tutorial-spotlight" style={spotlightStyle} />
      <section className="tutorial-panel" style={panelStyle} role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
        <small>{tutorialStep + 1} / {steps.length}</small>
        <h2 id="tutorial-title">{step.title}</h2>
        <p>{step.copy}</p>
        <div className="tutorial-progress" aria-hidden="true">{steps.map((_, index) => <i className={index === tutorialStep ? "active" : ""} key={index} />)}</div>
        <button className="primary-button" onClick={() => tutorialStep < steps.length - 1 ? setTutorialStep((current) => current + 1) : finishTutorial()}>{tutorialStep < steps.length - 1 ? "次へ" : "チュートリアルを終了"}</button>
      </section>
    </div>;
  };

  const supremeRows: Array<[keyof SupremeCup, string]> = [
    ["soup", "スープ"],
    ["noodle", "麺"],
    ["chashu", "チャーシュー"],
    ["ingredients", "具材"],
    ["toppings", "トッピング"],
    ["condiments", "薬味"],
    ["aromaticOil", "香味油・調味料"],
    ["finish", "仕上げ"],
    ["commitment", "自分なりのこだわり"],
  ];

  const SupremeScreen = () => {
    if (!currentSupreme) {
      return <><Header title="私の一杯" /><main className="content supreme-empty"><div className="page-intro"><small>最初の一杯</small><h1>今のあなたが一番好きなラーメンは、どんな一杯ですか？</h1><p>まずは、いつもの一杯から始めてみましょう。すべての項目を埋めなくても大丈夫です。</p></div><button className="primary-button full-button" onClick={() => { setSupremeForm({ ...emptySupremeCup, id: `supreme-${Date.now()}` }); setScreen("supremeEdit"); }}>最初の私の一杯を登録する</button></main></>;
    }
    const isShared = familyDishes.some((dish) => dish.sourceId === "supreme-current");
    return <><Header title="私の一杯" /><main className="supreme-detail">
      <div className="supreme-hero"><img src={currentSupreme.image} alt={currentSupreme.title} /><div><small>第{currentSupreme.generation}代・現在の一杯</small><h1>{currentSupreme.title}</h1><span>{currentSupreme.date}</span></div></div>
      <div className="content supreme-paper"><div className="supreme-heading"><span>私</span><div><small>山岡智子の特別なお品書き</small><strong>私の一杯</strong></div><span>杯</span></div>
        <dl className="supreme-composition">{supremeRows.map(([field, label]) => <div key={field}><dt>{label}</dt><dd>{currentSupreme[field] || "まだ決めていない"}</dd></div>)}</dl>
        {nextSupremeIdeas.length > 0 && <section className="next-idea-card"><small>次に試したい工夫</small>{nextSupremeIdeas.map((idea) => <strong key={idea}>{idea}</strong>)}</section>}
        {rememberedTips.length > 0 && <p className="remembered-count">修行で覚えている工夫　{rememberedTips.length}件</p>}
        {shareUpdatePrompt && <section className="share-confirm"><strong>家族の看板メニューも更新しますか？</strong><p>私の一杯を更新しても、自動では共有されません。</p><div><button className="primary-button" onClick={shareCurrentSupreme}>看板メニューを更新</button><button className="outline-button" onClick={() => setShareUpdatePrompt(false)}>今は更新しない</button></div></section>}
        <button className="primary-button full-button" onClick={() => openSupremeEditor(true)}>もう少し工夫してみる</button>
        <div className="supreme-actions"><button onClick={() => openSupremeEditor(false)}>内容を編集</button><button onClick={() => setScreen("supremeHistory")}>歴代の一杯を見る</button></div>
        <button className="share-button" onClick={shareCurrentSupreme}>{isShared ? "家族の看板メニューを更新する" : "家族の看板メニューに共有する"}</button>
      </div>
    </main></>;
  };

  const SupremeFormFields = () => {
    const options: Partial<Record<keyof SupremeCup, string[]>> = {
      soup: ["塩", "醤油", "味噌", "豚骨", "魚介", "鶏白湯", "その他", "まだ決めていない"],
      noodle: ["極細麺", "細麺", "中太麺", "太麺", "縮れ麺", "その他", "まだ決めていない"],
      chashu: ["豚バラ", "豚肩ロース", "鶏チャーシュー", "なし", "その他"],
      ingredients: ["卵", "メンマ", "ねぎ", "もやし", "コーン", "のり", "焼き鳥", "その他"],
      toppings: ["焼きのり1枚", "半熟卵", "メンマ", "ねぎ", "なし", "その他"],
      aromaticOil: ["なし", "ごま油をひとたらし", "鶏油", "ラー油", "その他"],
      finish: ["白ごま", "黒こしょう", "すだち", "なし", "その他"],
    };
    return <div className="supreme-form-fields">
      <label className="field-label">ラーメンの名前 <span className="required-mark">必須</span><input value={supremeForm.title} onChange={(event) => setSupremeForm((current) => ({ ...current, title: event.target.value }))} placeholder="商品名や、いつもの呼び方でも大丈夫" /></label>
      {supremeRows.map(([field, label]) => <section className="supreme-input-row" key={field}><label className="field-label">{label} <small>任意・自由入力できます</small><input list={`supreme-${field}`} value={String(supremeForm[field])} onChange={(event) => setSupremeForm((current) => ({ ...current, [field]: event.target.value }))} placeholder={field === "commitment" ? "例：最後までさっぱり食べられること" : "種類、量、切り方、調理方法など"} /></label>{options[field] && <datalist id={`supreme-${field}`}>{options[field]?.map((item) => <option value={item} key={item} />)}</datalist>}{options[field] && <div className="form-chips compact">{options[field]?.slice(0, 6).map((item) => <button type="button" className={supremeForm[field] === item ? "selected" : ""} key={item} onClick={() => setSupremeForm((current) => ({ ...current, [field]: item }))}>{item}</button>)}</div>}</section>)}
    </div>;
  };

  const SupremeEditor = ({ prototype = false }: { prototype?: boolean }) => <><Header title={prototype ? "新しい一杯を試作" : "私の一杯を編集"} /><main className="content supreme-editor">
    <div className="page-intro"><small>{prototype ? "現在の内容を引き継いでいます" : "今の好みを、好きな言葉で"}</small><h1>{prototype ? "変更したいところだけ試してみる" : "私の一杯を整える"}</h1><p>選択肢から選んでも、自分で詳しく書いても構いません。空欄があっても保存できます。</p></div>
    {supremeForm.image ? <div className="supreme-edit-photo"><img src={supremeForm.image} alt="登録するラーメン" /><button onClick={() => supremePhotoInput.current?.click()}>写真を変更</button></div> : <button className="supreme-photo-empty" onClick={() => supremePhotoInput.current?.click()}><Icon name="camera" size={32} /><strong>完成写真を選ぶ</strong></button>}
    <input ref={supremePhotoInput} className="hidden-input" type="file" accept="image/*" onChange={chooseSupremeFile} />
    <section className="exhibition-photos"><small>展示会用の写真から選ぶ</small><div>{["/images/sudachi-ramen.png", "/images/negi-yoseru.png", "/images/yofukashi-tamago.png"].map((image, index) => <button className={supremeForm.image === image ? "selected" : ""} key={image} onClick={() => setSupremeForm((current) => ({ ...current, image }))}><img src={image} alt={`展示用ラーメン ${index + 1}`} /></button>)}</div></section>
    {SupremeFormFields()}
    {prototype && <label className="field-label">食べた感想・変更した理由 <small>任意</small><textarea value={supremePrototype?.reflection ?? ""} onChange={(event) => setSupremePrototype((current) => current ? { ...current, reflection: event.target.value } : current)} placeholder="例：ごま油の香りがすだちとよく合い、もっと好きな味になった" /></label>}
    <button className="primary-button full-button" disabled={!supremeForm.title.trim() || !supremeForm.image} onClick={prototype ? saveSupremePrototype : saveSupremeProfile}>{prototype ? "この試作品を登録して比べる" : "この内容で保存する"}</button>
  </main></>;

  const SupremeCompare = () => {
    if (!currentSupreme || !supremePrototype) return null;
    const changes = supremeRows.filter(([field]) => currentSupreme[field] !== supremePrototype[field]);
    return <><Header title="二杯を食べ比べる" /><main className="content supreme-compare"><div className="page-intro"><small>違いを見ながら、自分の好みで決める</small><h1>今回の一杯は、これまでの一杯よりもあなたの好みに近づきましたか？</h1></div><div className="supreme-compare-photos"><figure><img src={currentSupreme.image} alt={currentSupreme.title} /><figcaption><small>現在の私の一杯</small><strong>{currentSupreme.title}</strong></figcaption></figure><figure><img src={supremePrototype.image} alt={supremePrototype.title} /><figcaption><small>今回の試作品</small><strong>{supremePrototype.title}</strong></figcaption></figure></div><section className="change-list"><h2>変更したところ</h2>{changes.length ? changes.map(([field, label]) => <div key={field}><span>{label}</span><p><del>{currentSupreme[field] || "なし"}</del><b>→</b><strong>{supremePrototype[field] || "なし"}</strong></p></div>) : <p>構成はそのまま。写真や食べた印象を比べて決められます。</p>}</section>{supremePrototype.reflection && <blockquote className="prototype-reflection">「{supremePrototype.reflection}」</blockquote>}<div className="comparison-actions"><button className="primary-button" onClick={promoteSupremePrototype}>新しい私の一杯にする</button><button className="outline-button" onClick={() => { setSupremeForm(supremePrototype); setScreen("supremePrototype"); }}>もう少し改良してみる</button><button className="outline-button" onClick={() => setScreen("supreme")}>今までの私の一杯を残す</button></div><p className="fineprint">どの選択でも、今回の試作記録は歴史に残ります。</p></main></>;
  };

  const SupremeHistory = () => <><Header title="歴代の私の一杯" /><main className="content supreme-history">
    <div className="page-intro"><small>好みが変わってきた足あと</small><h1>私の一杯の変遷</h1><p>詳しい構成を見比べ、気になった過去の工夫を次の試作へ引き継げます。</p></div>
    <div className="supreme-timeline">{[...supremeCups].sort((a, b) => b.generation - a.generation).map((cup) => {
      const isOpen = historyDetailId === cup.id;
      return <article className={cup.id === currentSupremeId ? "current" : ""} key={cup.id}>
        <div className="generation-mark">第{cup.generation}代</div><img src={cup.image} alt={cup.title} />
        <div><small>{cup.date}{cup.id === currentSupremeId ? " ・ 現在の一杯" : ""}</small><h2>{cup.title}</h2><p>{cup.reason}</p><dl><div><dt>スープ</dt><dd>{cup.soup || "未定"}</dd></div><div><dt>香味油</dt><dd>{cup.aromaticOil || "なし"}</dd></div></dl><button className="history-detail-toggle" onClick={() => setHistoryDetailId(isOpen ? "" : cup.id)}>{isOpen ? "詳しい構成を閉じる" : "詳しい構成を見る"}</button>{cup.id !== currentSupremeId && <button className="history-restore" onClick={() => { setCurrentSupremeId(cup.id); setShareUpdatePrompt(familyDishes.some((dish) => dish.sourceId === "supreme-current")); setScreen("supreme"); }}>この一杯に戻す</button>}</div>
        {isOpen && <section className="history-composition"><dl>{supremeRows.map(([field, label]) => <div key={field}><dt>{label}</dt><dd>{cup[field] || "まだ決めていない"}</dd></div>)}</dl><button onClick={() => { const id = `prototype-${Date.now()}`; setSupremeForm({ ...cup, id }); setSupremePrototype({ ...cup, id, baseId: currentSupreme?.id ?? cup.id, reflection: `第${cup.generation}代「${cup.title}」の構成を参考に試作` }); setScreen("supremePrototype"); window.scrollTo({ top: 0 }); }}>この内容を参考に試作する</button></section>}
      </article>;
    })}</div>
    {supremeTrials.length > 0 && <section className="trial-history"><h2>これまでの試作記録</h2>{supremeTrials.map((trial) => <div key={trial.id}><img src={trial.image} alt={trial.title} /><span><strong>{trial.title}</strong><small>{trial.reflection || "試したことを記録しました"}</small></span></div>)}</section>}
  </main></>;

  const GoalScreen = () => {
    const soups = ["醤油", "味噌", "塩", "豚骨", "鶏白湯", "魚介", "その他"];
    const traits = ["あっさり", "こってり", "濃厚", "あっさりだけどコクがある", "辛い", "その他"];
    const priorities = ["スープ", "麺", "チャーシュー", "味玉", "トッピング", "見た目", "その他"];
    const toggle = (field: "targetTraits" | "priorities", item: string) => setDraft((current) => ({ ...current, [field]: current[field].includes(item) ? current[field].filter((value) => value !== item) : [...current[field], item] }));
    const saveGoal = () => {
      const name = draft.goal.trim() || "名前を考え中の一杯";
      const existing = goalPlans.find((plan) => plan.name === name);
      const plan: GoalPlan = { id: existing?.id || `goal-${Date.now()}`, name, soup: draft.targetSoup, traits: draft.targetTraits, priorities: draft.priorities, otherTrait: draft.otherTrait.trim() };
      setGoalPlans((current) => [plan, ...current.filter((item) => item.id !== plan.id)]);
      setGoals((current) => current.includes(name) ? current : [...current, name]);
      setDraft((current) => ({ ...current, goal: name, soup: current.targetSoup, flavor: flavorFromSoup(current.targetSoup, current.flavor) }));
      setScreen("workshop");
    };
    return <><Header title="私の一杯の目標" /><main className="content goal-screen compact-form"><div className="page-intro"><small>後から何度でも編集できます</small><h1>目指す一杯を具体的に</h1><p>決まっている項目だけで大丈夫。選択肢から気軽に設定できます。</p></div><section className="goal-form-card"><span className="form-number">一</span><div><label className="field-label">作りたいラーメンの名前 <small>任意</small><input value={draft.goal} onChange={(event) => setDraft((current) => ({ ...current, goal: event.target.value }))} placeholder="例：究極の濃厚醤油ラーメン" /></label></div></section><section className="goal-form-card"><span className="form-number">二</span><div><h2>スープの種類 <small>任意</small></h2><div className="form-chips">{soups.map((item) => <button className={draft.targetSoup === item ? "selected" : ""} key={item} onClick={() => setDraft((current) => { const targetSoup = current.targetSoup === item ? "" : item; return { ...current, targetSoup, soup: targetSoup, flavor: flavorFromSoup(targetSoup, current.flavor) }; })}>{item}</button>)}</div></div></section><section className="goal-form-card"><span className="form-number">三</span><div><h2>目指したい味や特徴 <small>複数選択できます</small></h2><div className="form-chips wide">{traits.map((item) => <button className={draft.targetTraits.includes(item) ? "selected" : ""} key={item} onClick={() => toggle("targetTraits", item)}>{item}</button>)}</div>{draft.targetTraits.includes("その他") && <input className="inline-input" value={draft.otherTrait} onChange={(event) => setDraft((current) => ({ ...current, otherTrait: event.target.value }))} placeholder="自由に特徴を書く" />}</div></section><section className="goal-form-card"><span className="form-number">四</span><div><h2>こだわりたいポイント <small>複数選択できます</small></h2><div className="form-chips">{priorities.map((item) => <button className={draft.priorities.includes(item) ? "selected" : ""} key={item} onClick={() => toggle("priorities", item)}>{item}</button>)}</div></div></section><button className="primary-button full-button" onClick={saveGoal}>この目標を保存して試作へ</button><p className="fineprint">未入力の項目は、作りながら後で追加できます。</p></main></>;
  };

  const QuickCreate = () => <><Header title={quickDraft.id ? "一杯の記録を編集" : "ラーメンを作成する"} /><main className="content quick-create"><div className="page-intro"><small>写真と名前だけで完成</small><h1>{quickDraft.id ? "記録を編集する" : "今日の一杯を気軽に残す"}</h1><p>目標や細かな項目はありません。あとから何度でも編集できます。</p></div>{quickDraft.image ? <div className="quick-photo"><img src={quickDraft.image} alt="登録するラーメン" /><button onClick={() => setQuickDraft((current) => ({ ...current, image: "" }))}>写真を変更</button></div> : <div className="quick-photo-empty"><Icon name="camera" size={36} /><strong>ラーメンの写真</strong><span>登録に必要です</span></div>}<input ref={quickCameraInput} className="hidden-input" type="file" accept="image/*" capture="environment" onChange={chooseQuickFile} /><input ref={quickAlbumInput} className="hidden-input" type="file" accept="image/*" onChange={chooseQuickFile} /><div className="quick-photo-actions"><button className="primary-button" onClick={() => quickCameraInput.current?.click()}>写真を撮る</button><button className="outline-button" onClick={() => quickAlbumInput.current?.click()}>アルバムから選ぶ</button></div><button className="sample-button" onClick={() => setQuickDraft((current) => ({ ...current, image: "/images/yofukashi-tamago.png" }))}><Icon name="sparkle" size={17} />展示用の写真で試す</button><label className="field-label">ラーメンの名前 <span className="required-mark">必須</span><input value={quickDraft.title} onChange={(event) => setQuickDraft((current) => ({ ...current, title: event.target.value }))} placeholder="例：夜更かしたまごラーメン" /></label><label className="field-label">説明・メモ <small>任意</small><textarea value={quickDraft.note} onChange={(event) => setQuickDraft((current) => ({ ...current, note: event.target.value }))} placeholder="作ったときのことを、ひとこと" /></label><p className="auto-date">作成日は保存時に自動で記録されます。</p><button className="primary-button full-button" disabled={!quickDraft.image || !quickDraft.title.trim()} onClick={saveQuickRamen}>{quickDraft.id ? "変更を保存する" : "自分のアルバムに保存する"}</button></main></>;

  const QuickAlbum = () => <><Header title="自分のラーメンアルバム" /><main className="content quick-album"><div className="page-intro"><small>気軽に残した、日々の一杯</small><h1>ラーメンアルバム</h1><p>写真を押すと、名前やメモを編集できます。</p></div><button className="primary-button full-button" onClick={() => { setQuickDraft(emptyQuickRamen); setScreen("quickCreate"); }}><Icon name="camera" />新しい一杯を登録する</button>{quickRamens.length ? <div className="quick-album-grid">{quickRamens.map((item) => <button key={item.id} onClick={() => { setQuickDraft(item); setScreen("quickCreate"); }}><img src={item.image} alt={item.title} /><div><small>{item.date}{item.shared ? " ・ 家族に共有済み" : ""}</small><strong>{item.title}</strong>{item.note && <p>{item.note}</p>}<span>記録を見る・編集する ›</span></div></button>)}</div> : <div className="empty-note"><Icon name="bowl" size={34} /><strong>まだ一杯もありません</strong><p>写真と名前だけで、最初の一杯を残せます。</p></div>}</main></>;

  const WorkshopScreen = () => {
    const advice = draft.targetSoup === "醤油" ? "醤油を主役にするなら、最初は具材を絞ると自分の好みを見つけやすいよ。" : draft.noodle ? `${draft.noodle}を選んだんだね。スープとのなじみを、最初のひと口で確かめてみよう。` : "まずは、いちばん変えたいところを一つ選ぶと迷わないよ。";
    const toggleTopping = (item: string) => setDraft((current) => ({ ...current, toppings: (current.toppings ?? []).includes(item) ? current.toppings.filter((value) => value !== item) : [...(current.toppings ?? []), item] }));
    return <><Header title="私の一杯を試作" /><main className="content workshop-screen"><section className="workshop-goal"><small>今回の目標</small><strong>{draft.goal || "自由な一杯"}</strong><button onClick={() => setScreen("goal")}>目標を編集</button></section><div className="workshop-intro"><h1>一つの画面で組み立てる</h1><p>目標に合わせて、麺や具材を選べます。</p></div>
      <fieldset className="build-field build-card"><legend>麺を選ぶ <small>任意</small></legend><div>{["細麺", "中太麺", "ちぢれ麺", "太麺"].map((item) => <button className={draft.noodle === item ? "selected" : ""} onClick={() => setDraft((current) => ({ ...current, noodle: item }))} key={item}>{item}</button>)}</div></fieldset>
      <fieldset className="build-field build-card"><legend>添えたい具材 <small>複数選択・任意</small></legend><div>{["ねぎ", "たまご", "のり", "チャーシュー", "家にあるもの", "その他"].map((item) => <button className={(draft.toppings ?? []).includes(item) ? "selected" : ""} onClick={() => toggleTopping(item)} key={item}>{item}</button>)}</div></fieldset>
      <section className="advice-bubble"><MasterPortrait id={draft.master} small /><div><small>{currentMaster.name}から、今の一言</small><p>「{advice}」</p><button onClick={() => setScreen("masters")}>ほかの師匠にも聞く</button></div></section>
      <button className="outline-button" onClick={saveProgress}>ここまでを保存して閉じる</button><button className="primary-button full-button" disabled={!draft.noodle} onClick={() => { setDraft((current) => ({ ...current, soup: current.targetSoup, flavor: flavorFromSoup(current.targetSoup, current.flavor), freeform: false, choice: `${current.targetSoup || "目標のスープ"}と${current.noodle}の組み合わせを試す` })); setScreen("task"); }}>選んだ内容で作り始める</button><button className="free-create-button" onClick={() => { setDraft((current) => ({ ...current, soup: current.targetSoup, flavor: flavorFromSoup(current.targetSoup, current.flavor), freeform: true, noodle: "", toppings: [], choice: "選択項目を使わず、自由に作る" })); setScreen("task"); }}><strong>自由に作成する</strong><small>麺・具材を選ばず、写真と名前の記録へ進む</small></button>
    </main></>;
  };

  const TrainingHome = () => {
    const isUnlocked = (difficulty: Difficulty) => difficulty === "初級" || (difficulty === "中級" && rankIndex >= 1) || (difficulty === "上級" && rankIndex >= 2);
    return <><Header title="師匠との修行" /><main className="content training-home"><section className="training-rank-card"><div><small>現在の修行ランク</small><strong>{ranks[rankIndex]}</strong><span>{trainingAttempts.length}杯を再現しました</span></div><div className="rank-seal">{rankIndex + 1}</div><div className="rank-progress"><div><i style={{ width: `${rankProgress}%` }} /></div><span>{rankIndex >= 4 ? "達人として腕を磨いています" : `次の「${ranks[rankIndex + 1]}」まであと${nextRankAt - trainingAttempts.length}回`}</span></div></section><div className="page-intro"><small>見本をよく見て、自分の手で</small><h1>どの一杯を再現する？</h1><p>ヒントを見ても減点はありません。写真から作りたい一杯を選びましょう。</p></div><p className="scoring-note">点数は入力内容から算出する参考値で、写真や調理内容は分析しません。展示用のサンプル点数も含まれます。</p>{(["初級", "中級", "上級"] as Difficulty[]).map((difficulty) => <section className="training-level" key={difficulty}><div className="training-level-heading"><div><span>{difficulty}</span><strong>{difficulty === "初級" ? "手軽なアレンジ" : difficulty === "中級" ? "組み合わせを学ぶ" : "仕込みと盛り付け"}</strong></div>{!isUnlocked(difficulty) && <small>{difficulty === "中級" ? "見習い" : "一人前"}で解放</small>}</div><div className={!isUnlocked(difficulty) ? "challenge-grid locked" : "challenge-grid"}>{trainingChallenges.filter((item) => item.difficulty === difficulty).map((challenge) => { const attempts = trainingAttempts.filter((item) => item.challengeId === challenge.id); const best = attempts.length ? Math.max(...attempts.map((item) => item.score)) : null; return <button key={challenge.id} disabled={!isUnlocked(difficulty)} onClick={() => startTraining(challenge)}><div className="challenge-image"><img src={challenge.image} alt={`${challenge.title}の完成見本`} />{!isUnlocked(difficulty) && <span>まだ準備中</span>}{best && <b>最高参考点 {best}点</b>}</div><div className="challenge-copy"><small>{masters[challenge.master].name} ・ {challenge.difficulty}</small><h2>{challenge.title}</h2><p>{challenge.ingredients.join("・")}</p></div></button>; })}</div></section>)}<button className="outline-button" onClick={() => setScreen("trainingRecords")}>これまでの修行記録を見る</button></main></>;
  };

  const TrainingDetail = () => <><Header title="修行のお題" /><main className="training-detail"><div className="training-hero"><img src={selectedTraining.image} alt={`${selectedTraining.title}の完成見本`} /><span>完成見本</span><div><small>{selectedTraining.difficulty} ・ {masters[selectedTraining.master].name}</small><h1>{selectedTraining.title}</h1></div></div><div className="content training-detail-body"><section className="master-speech"><MasterPortrait id={selectedTraining.master} small /><div><small>{masters[selectedTraining.master].specialty}</small><p>「{selectedTraining.message}」</p></div></section><section className="training-focus"><small>見本で注目するところ</small><strong>{selectedTraining.focus}</strong><div>{selectedTraining.ingredients.map((item) => <span key={item}>{item}</span>)}</div></section>{trainingDraft.hintCount > 0 && <section className="hint-stack"><h2>師匠からのヒント</h2>{selectedTraining.hints.slice(0, trainingDraft.hintCount).map((hint, index) => <div key={hint}><span>{index + 1}</span><p>{hint}</p></div>)}<small>ヒントを聞いても減点はありません。</small></section>}<button className="outline-button hint-button" disabled={trainingDraft.hintCount >= selectedTraining.hints.length} onClick={() => setTrainingDraft((current) => ({ ...current, hintCount: Math.min(selectedTraining.hints.length, current.hintCount + 1) }))}><Icon name="sparkle" />{trainingDraft.hintCount ? "もう一つヒントを聞く" : "師匠にヒントを聞く"}</button><button className="primary-button full-button" onClick={() => setScreen("trainingSubmit")}>この一杯を作ってみる</button></div></main></>;

  const TrainingSubmit = () => (
    <>
      <Header title="修行の内容を記録" />
      <main className="content training-submit">
        <div className="page-intro">
          <small>見本と自分の一杯を見比べる</small>
          <h1>できた一杯と取り組みを記録</h1>
          <p>写真は記録用です。食材名と工夫の入力から、簡易な参考点を計算します。</p>
        </div>
        <div className="submission-compare">
          <figure><img src={selectedTraining.image} alt="師匠の完成見本" /><figcaption>師匠の見本</figcaption></figure>
          <figure className={!trainingDraft.photo ? "empty" : ""}>
            {trainingDraft.photo ? <img src={trainingDraft.photo} alt="自分が作ったラーメン" /> : <Icon name="camera" size={30} />}
            <figcaption>自分の一杯</figcaption>
          </figure>
        </div>
        <input ref={trainingCameraInput} className="hidden-input" type="file" accept="image/*" capture="environment" onChange={chooseTrainingFile} />
        <input ref={trainingAlbumInput} className="hidden-input" type="file" accept="image/*" onChange={chooseTrainingFile} />
        <button className="primary-button photo-main" onClick={() => trainingCameraInput.current?.click()}>
          <Icon name="camera" />
          <span><strong>作った一杯を撮る</strong><small>写真は記録用です。採点には使いません</small></span>
        </button>
        <button className="outline-button" onClick={() => trainingAlbumInput.current?.click()}>アルバムから選ぶ</button>
        <section className="exhibition-photos">
          <small>展示会用の写真から選ぶ</small>
          <div>{["/images/sudachi-ramen.png", "/images/negi-yoseru.png", "/images/yakitori-ramen.jpg"].map((image, index) => <button className={trainingDraft.photo === image ? "selected" : ""} key={image} onClick={() => setTrainingDraft((current) => ({ ...current, photo: image }))}><img src={image} alt={`展示用の提出写真 ${index + 1}`} /></button>)}</div>
        </section>
        <label className="field-label">使用した食材<input value={trainingDraft.ingredients} onChange={(event) => setTrainingDraft((current) => ({ ...current, ingredients: event.target.value }))} placeholder="例：塩ラーメン、すだち、ねぎ" /></label>
        <label className="field-label">工夫したこと <small>任意</small><textarea value={trainingDraft.effort} onChange={(event) => setTrainingDraft((current) => ({ ...current, effort: event.target.value }))} placeholder="例：すだちを薄く切って重ねた" /></label>
        <label className="field-label">食べてみた感想 <small>任意</small><textarea value={trainingDraft.impression} onChange={(event) => setTrainingDraft((current) => ({ ...current, impression: event.target.value }))} placeholder="味や香りは、自分が感じた言葉でどうぞ" /></label>
        <p className="scoring-note">参考点は78点を基準に、お題の食材名と入力欄の文字一致数×3点、工夫欄の記入があれば2点を加算します。計算式上の上限は94点ですが、現在のお題は食材3項目のため最高89点です。写真・盛り付け・調理の出来・味・香り・感想の内容・工夫の具体性は評価せず、師匠やAIが写真を確認することもありません。</p>
        <button className="primary-button full-button" disabled={!trainingDraft.photo || !trainingDraft.ingredients.trim()} onClick={submitTraining}>参考点を表示する</button>
      </main>
    </>
  );

  const TrainingResult = () => {
    if (!latestTrainingAttempt) return null;
    const rankedUp = trainingAttempts.length % 3 === 0;
    return (
      <>
        <Header title="修行の参考点" />
        <main className="content training-result">
          {rankedUp && <section className="rank-up-banner"><span>昇</span><div><small>修行を続けた成果です</small><strong>「{ranks[rankIndex]}」に昇格！</strong><p>{rankIndex === 1 ? "中級のお題が解放されました。" : "新しいお題に挑戦できます。"}</p></div></section>}
          <div className="result-photos">
            <figure><img src={selectedTraining.image} alt="完成見本" /><figcaption>見本</figcaption></figure>
            <figure><img src={latestTrainingAttempt.image} alt="提出したラーメン" /><figcaption>今回の一杯</figcaption></figure>
          </div>
          <section className="result-score">
            <small>入力内容から算出した参考点</small>
            <strong>{latestTrainingAttempt.score}<span>点</span></strong>
            <p>写真・盛り付け・調理の出来・味・香りを評価した点数ではありません。</p>
            <div className="result-master"><span>ルールによる模擬採点</span></div>
          </section>
          <p className="scoring-note">計算方法：78点＋（お題の食材名と入力欄の文字一致数×3点）＋（工夫欄の記入ありで2点）。現在のお題は食材3項目のため最高89点です。写真・調理の出来・味・香り・感想の内容・工夫の具体性は評価しません。</p>
          <div className="result-points">
            <div><span>この課題のポイント</span><strong>{latestTrainingAttempt.good}</strong></div>
            <div><span>次に試せるヒント</span><strong>{latestTrainingAttempt.next}</strong></div>
          </div>
          <section className="training-learning"><small>今回覚えた工夫</small><h2>{trainingLearning.tip}</h2><div className="learning-compare"><div><span>現在の私の一杯</span><strong>{trainingLearning.label}：{trainingLearning.current}</strong></div><b>→</b><div><span>今回の修行</span><strong>{trainingLearning.label}：{trainingLearning.trial}</strong></div></div><blockquote>「{trainingLearning.message}」<small>{masters[selectedTraining.master].name}</small></blockquote><p>修行ランクとは別に、取り入れるかどうかは自分の好みで決められます。</p><div className="learning-actions"><button className="primary-button" onClick={() => saveTrainingIdea(true)}>次に試してみる</button><button className="outline-button" onClick={() => saveTrainingIdea(false)}>工夫だけ覚えておく</button><button className="outline-button" onClick={() => setScreen("supreme")}>今の一杯のままでいい</button></div></section>
          <section className="result-progress"><div><span>現在の修行ランク</span><strong>{ranks[rankIndex]}</strong></div><div className="rank-progress"><div><i style={{ width: `${rankProgress}%` }} /></div><span>{rankIndex >= 4 ? "達人として挑戦中" : `次のランクまであと${nextRankAt - trainingAttempts.length}回`}</span></div></section>
          <div className="result-actions"><button className="primary-button" onClick={() => startTraining(selectedTraining)}>もう一度挑戦する</button><button className="outline-button" onClick={() => setScreen("training")}>別の修行に挑戦する</button>{latestTrainingAttempt.shared ? <p>みんなモードに共有済みです</p> : <button className="share-button" onClick={shareTraining}>みんなモードに新メニューとして共有する</button>}</div>
        </main>
      </>
    );
  };

  const TrainingRecords = () => (
    <>
      <Header title="これまでの修行記録" />
      <main className="content training-records">
        <div className="page-intro">
          <small>挑戦したことが、腕になる</small>
          <h1>修行の足あと</h1>
          <p>点数にかかわらず、挑戦した回数がランクにつながります。</p>
        </div>
        <section className="record-rank-strip"><strong>{ranks[rankIndex]}</strong><span>{trainingAttempts.length}杯に挑戦</span></section>
        <p className="scoring-note">点数は入力内容から算出する参考値で、写真・調理の出来・味・香りは評価しません。初期表示の展示用サンプル記録には、現在の計算方法で算出していない値が含まれます。</p>
        <div className="training-record-list">
          {trainingAttempts.map((attempt) => {
            const challenge = trainingChallenges.find((item) => item.id === attempt.challengeId);
            const previous = trainingAttempts.filter((item) => item.challengeId === attempt.challengeId && item.id !== attempt.id)[0];
            return challenge ? (
              <article key={attempt.id}>
                <div className="training-record-photos"><img src={challenge.image} alt="見本" /><img src={attempt.image} alt="作った一杯" /></div>
                <div>
                  <small>{attempt.date} ・ {masters[challenge.master].name}</small>
                  <h2>{challenge.title}</h2>
                  <strong className="record-score">{attempt.score}点</strong>
                  {previous && <div className="previous-attempt"><span>前回との比較</span><img src={previous.image} alt="前回の一杯" /><small>前回 {previous.score}点 → 今回 {attempt.score}点</small></div>}
                  <button onClick={() => startTraining(challenge)}>もう一度挑戦する</button>
                </div>
              </article>
            ) : null;
          })}
        </div>
        <button className="outline-button" onClick={() => setScreen("training")}>修行のお題一覧へ</button>
      </main>
    </>
  );

  const MasterCard = ({ id }: { id: MasterId }) => <button className={`master-card ${draft.master === id ? "selected" : ""}`} onClick={() => setDraft((d) => ({ ...d, master: id, choice: "" }))}>
    <MasterPortrait id={id} /><div><small>{masters[id].specialty}</small><strong>{masters[id].name}</strong><span>{id === "hana" ? "盛り方を見比べる" : id === "gen" ? "食べ方を二つ試す" : "残りものを生かす"}</span></div>
  </button>;

  const MastersScreen = () => {
    const previous = soloRecords.find((record) => record.master === draft.master);
    const opposite = previous?.choice.includes("寄せ") ? "今日は、ねぎを全体に散らしてみる" : "今日は、ねぎを片側に寄せてみる";
    return <><Header title="今日は、誰に教わろうか" /><main className="content masters-screen">
      {latestSolo && <section className="welcome-back"><img src={latestSolo.image} alt={latestSolo.title} /><div><small>{masters[latestSolo.master].name}が覚えています</small><strong>この前の「{latestSolo.title}」</strong><p>{latestSolo.master === "hana" ? `この前は${latestSolo.choice.includes("寄せ") ? "寄せて" : "散らして"}盛ったね。今日は同じねぎを、${latestSolo.choice.includes("寄せ") ? "散らして" : "寄せて"}みる？` : "この前の気づきから、もう一歩試してみる？"}</p></div></section>}
      <div className="counter-scene"><div className="counter-title"><small>三人とも、カップラーメン大歓迎</small><h1>小さな食堂の師匠たち</h1></div><div className="master-row"><MasterCard id="hana" /><MasterCard id="gen" /><MasterCard id="maki" /></div><div className="counter-board" /></div>
      {latestSolo?.master === "hana" && draft.master === "hana" && <div className="return-actions"><button className="primary-button" onClick={() => startChoice("hana", opposite)}>試してみる</button><button className="outline-button" onClick={() => setDraft((d) => ({ ...d, master: "gen" }))}>今日は別の師匠へ</button></div>}
      <section className="master-focus"><div className="master-talk"><MasterPortrait id={draft.master} small /><p>「{currentMaster.line}」</p></div>
        {draft.master === "hana" && <><h2>今日のお昼なら、どっちの盛り方が好き？</h2><div className="sample-pair"><button onClick={() => setDraft((d) => ({ ...d, choice: "今日は、ねぎを全体に散らしてみる" }))} className={draft.choice.includes("散ら") ? "selected" : ""}><img src="/images/negi-chirasu.png" alt="ねぎを全体に散らした塩ラーメン" /><strong>全体に散らす</strong></button><button onClick={() => setDraft((d) => ({ ...d, choice: "今日は、ねぎを片側に寄せてみる" }))} className={draft.choice.includes("寄せ") ? "selected" : ""}><img src="/images/negi-yoseru.png" alt="ねぎを片側に寄せた塩ラーメン" /><strong>片側に寄せる</strong></button></div><button className="primary-button full-button" disabled={!draft.choice} onClick={() => startChoice("hana", draft.choice)}>今日はこっちで作る</button></>}
        {draft.master === "gen" && <><h2>二つの食べ方を、順番に</h2><div className="taste-steps"><div><span>一</span><i className="plain-bowl" /><strong>ひと口目は<br />そのまま</strong></div><b>→</b><div><span>二</span><i className="herb-bowl" /><strong>途中で<br />薬味を足す</strong></div></div><button className="primary-button full-button" onClick={() => startChoice("gen", masters.gen.challenge)}>この食べ方を試す</button></>}
        {draft.master === "maki" && <><h2>家に、ちょっと残ってるものは？</h2><div className="ingredient-options">{["刻みねぎ", "昨日の焼き鳥", "その他"].map((item) => <button className={draft.choice.startsWith(item) ? "selected" : ""} key={item} onClick={() => setDraft((d) => ({ ...d, choice: `${item}を使ってみる` }))}>{item}</button>)}</div>{draft.choice.startsWith("その他") && <input className="inline-input" value={otherIngredient} onChange={(e) => { setOtherIngredient(e.target.value); setDraft((d) => ({ ...d, choice: `${e.target.value || "家にあるもの"}を使ってみる` })); }} placeholder="使いたいもの" />}<button className="primary-button full-button" disabled={!draft.choice} onClick={() => startChoice("maki", draft.choice)}>この食材で作る</button></>}
      </section>
      {soloRecords.length > 0 && <button className="menu-link-card" onClick={() => setScreen("records")}><span className="menu-link-icon"><Icon name="book" /></span><span><strong>自分の一杯帳を開く</strong><small>{soloRecords.length}杯の工夫が残っています</small></span><span className="arrow">›</span></button>}
    </main></>;
  };

  const TaskScreen = () => <><Header title={draft.choice ? draft.freeform ? "自由な一杯を記録" : `${currentMaster.name}のお題` : "家族に投稿する"} family={!draft.choice} /><main className="content task-screen">
    {draft.choice ? draft.freeform ? <section className="active-task free-task"><div className="task-master"><Icon name="bowl" size={34} /><div><small>決まりごとはありません</small><h1>好きな方法で、一杯を作ろう</h1></div></div><p>スープや麺を選ばなくても大丈夫。できたら写真と名前だけで記録できます。</p></section> : <section className="active-task"><div className="task-master"><MasterPortrait id={draft.master} small /><div><small>今日試すこと</small><h1>{draft.choice}</h1></div></div><p>{currentMaster.challenge}</p><div className="task-reminder">この画面は閉じても大丈夫。<br />選んだ工夫を覚えておきます。</div></section> : <div className="page-intro family-register-intro"><small>家族への投稿</small><h1>できた一杯を、一枚</h1><p>写真と名前を添えて、家族に共有します。</p></div>}
    {draft.photo ? <section className="resume-photo"><img src={draft.photo} alt="仮保存した一杯" /><div><small>写真は仮保存されています</small><strong>さあ、のびる前にどうぞ</strong><p>食べ終わったら、ここから名づけられます。</p></div><button className="primary-button full-button" onClick={() => setScreen("register")}>この一杯に名前をつける</button></section> :
      <><button className="primary-button photo-main" onClick={() => cameraInput.current?.click()}><Icon name="camera" size={25} /><span><strong>できた一杯を撮る</strong><small>撮った時点で仮保存します</small></span></button><button className="outline-button" onClick={() => albumInput.current?.click()}>アルバムから写真を選ぶ</button><button className="sample-button" onClick={useSample}><Icon name="sparkle" size={17} />展示用の見本写真で試す</button></>}
    <input ref={cameraInput} className="hidden-input" type="file" accept="image/*" capture="environment" onChange={chooseFile} /><input ref={albumInput} className="hidden-input" type="file" accept="image/*" onChange={chooseFile} />
    {draft.photo && <button className="text-switch" onClick={() => setDraft((d) => ({ ...d, photo: "" }))}>写真を撮り直す</button>}
  </main></>;

  const RegisterScreen = () => <><Header title={draft.choice ? "一杯に名前をつける" : "投稿内容を入力する"} family={!draft.choice} /><main className="content register-content">
    <div className="register-preview"><img src={draft.photo} alt="選んだラーメン" /><span>{draft.choice || "この写真を家族に共有します"}</span></div>
    {draft.choice && <div className="eat-first"><strong>さあ、のびる前にどうぞ</strong><span>写真とお題は仮保存済みです。食後にゆっくり続けられます。</span></div>}
    <label className="field-label">料理名<input value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} placeholder="例：ねぎ山しお" /></label>
    <fieldset className="choice-field"><legend>部門</legend><div className="category-options">{(["一般部門", "カップラーメン部門"] as Category[]).map((item) => <button type="button" className={draft.category === item ? "selected" : ""} onClick={() => setDraft((d) => ({ ...d, category: item }))} key={item}>{item}</button>)}</div></fieldset>
    {draft.master === "gen" && draft.choice && !draft.freeform && <fieldset className="reflection"><legend>足してみて、いちばん変わったのは？</legend><div>{["香り", "食感", "あまり変わらなかった"].map((item) => <button className={draft.reflection === item ? "selected" : ""} onClick={() => setDraft((d) => ({ ...d, reflection: item }))} key={item}>{item}</button>)}</div><small>どの答えも、あなたの大切な気づきです。</small></fieldset>}
    {!draft.choice && <label className="field-label">食べたお店や場所 <small>任意</small><input value={draft.location} onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))} placeholder="例：駅前の麺処、家の台所" /></label>}
    <label className="field-label">ひとこと <small>任意</small><textarea value={draft.note} onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))} placeholder="作ったときのことを、ひとこと" /></label>
    <button className="primary-button full-button" disabled={!draft.title.trim() || (!draft.freeform && draft.master === "gen" && !!draft.choice && !draft.reflection)} onClick={draft.choice ? () => setScreen("complete") : addFamilyDish}>{draft.choice ? "完成として登録する" : "試作品として家族に投稿する"}</button>
  </main></>;

  const CompleteScreen = () => <><Header title="私の一杯に仕上げる" /><main className="content complete-screen"><div className="completion-photo"><img src={draft.photo} alt={draft.title} /><span>完成</span></div><div className="page-intro"><small>{draft.goal || "今日の一杯"}</small><h1>{draft.title}</h1><p>自分で選んだ工夫と写真を、そのまま一杯帳へ残します。</p></div><section className="self-score"><h2>今日の自分に点をつける？</h2><p>採点は任意です。点数がなくても大切な完成品です。</p><div>{[70, 80, 90, 100].map((score) => <button className={draft.score === score ? "selected" : ""} key={score} onClick={() => setDraft((current) => ({ ...current, score }))}>{score}<small>点</small></button>)}</div>{draft.score && <button className="score-skip" onClick={() => setDraft((current) => ({ ...current, score: undefined }))}>採点をやめる</button>}</section><button className="primary-button full-button" onClick={saveSolo}>{draft.score ? `${draft.score}点で一杯帳に残す` : "採点せず一杯帳に残す"}</button></main></>;

  const ReviewScreen = () => {
    if (!selectedSolo) return null;
    const sameMaster = soloRecords.filter((record) => record.master === selectedSolo.master);
    return <><Header title="師匠の講評" /><main className="detail-content"><section className="review-hero"><img src={selectedSolo.image} alt={selectedSolo.title} /><div className={`master-stamp ${selectedSolo.master}`}><span>{masters[selectedSolo.master].name.replace("師匠", "")}</span><strong>お墨付き</strong></div></section><div className="detail-body">
      <small className="maker">{selectedSolo.goal ? `目標　${selectedSolo.goal}` : "今日試したこと"}</small><h1 className="tried-line">{selectedSolo.choice}</h1><h2 className="dish-title">{selectedSolo.title}</h2><Meta flavor={selectedSolo.flavor} category={selectedSolo.category} />{selectedSolo.score && <p className="solo-score">自己採点 <strong>{selectedSolo.score}点</strong></p>}{(selectedSolo.materials || selectedSolo.method || selectedSolo.impression || selectedSolo.improvement) && <section className="saved-trial-details">{selectedSolo.materials && <div><small>材料</small><p>{selectedSolo.materials}</p></div>}{selectedSolo.amounts && <div><small>分量</small><p>{selectedSolo.amounts}</p></div>}{selectedSolo.method && <div><small>作り方</small><p>{selectedSolo.method}</p></div>}{selectedSolo.impression && <div><small>感想</small><p>{selectedSolo.impression}</p></div>}{selectedSolo.improvement && <div><small>次回の改善点</small><p>{selectedSolo.improvement}</p></div>}</section>}
      <section className="master-review open-review"><div className="master-heading"><MasterPortrait id={selectedSolo.master} small /><div><small>{masters[selectedSolo.master].specialty}</small><strong>{masters[selectedSolo.master].name}</strong></div><div className="score"><strong>花丸</strong></div></div><blockquote>「{selectedSolo.review}」</blockquote><div className="review-point"><small>今回、認めた工夫</small><strong>{selectedSolo.freeform ? "自分の方法で作り、写真と名前を残したこと" : selectedSolo.master === "hana" ? "ねぎの置き方を自分で選んだこと" : selectedSolo.master === "gen" ? `${selectedSolo.reflection}という自分の気づき` : `${selectedSolo.choice.replace("を使ってみる", "")}をまた使える工夫にしたこと`}</strong></div></section>
      <div className="certified-note"><span className="master-seal">認</span><div><strong>{masters[selectedSolo.master].name}のお墨付き</strong><small>写真の余白に一度だけ押し、一杯帳に残しました</small></div></div>
      {sameMaster.length >= 2 && <button className="primary-button full-button" onClick={() => setScreen("compare")}>前回の一杯と見比べる</button>}
      <button className="outline-button" onClick={() => setScreen("records")}>自分の一杯帳を開く</button>
      <button className="outline-button" onClick={() => { setDraft(normalizeDraft({ id: selectedSolo.id, title: selectedSolo.title, photo: selectedSolo.image, flavor: selectedSolo.flavor, category: selectedSolo.category, note: selectedSolo.note, master: selectedSolo.master, choice: selectedSolo.choice, reflection: selectedSolo.reflection ?? "", goal: selectedSolo.goal ?? "", targetSoup: selectedSolo.soup ?? selectedSolo.flavor, soup: selectedSolo.soup ?? selectedSolo.flavor, noodle: selectedSolo.noodle ?? "", toppings: selectedSolo.toppings ?? [], score: selectedSolo.score, materials: selectedSolo.materials ?? "", amounts: selectedSolo.amounts ?? "", method: selectedSolo.method ?? "", impression: selectedSolo.impression ?? "", improvement: selectedSolo.improvement ?? "", freeform: selectedSolo.freeform })); setScreen("register"); }}>この試作記録を編集する</button>
      {selectedSolo.shared ? <p className="shared-state">みんなモードの家族に共有済み</p> : <button className="share-button" onClick={() => shareSolo(selectedSolo)}>この試作を家族に共有する</button>}
      <button className="text-switch detail-switch" onClick={() => setScreen("masters")}>師匠のところへ戻る</button>
    </div></main></>;
  };

  const CompareScreen = () => {
    if (!selectedSolo) return null;
    const pair = soloRecords.filter((record) => record.master === selectedSolo.master).slice(0, 2);
    return <><Header title="二杯を見比べる" /><main className="content compare-screen"><div className="page-intro"><small>工夫したから、違いが見える</small><h1>どちらをまた作りたい？</h1><p>選んだ一杯を「自分の定番」として残します。</p></div><div className="compare-pair">{pair.map((record) => <button className={record.standard ? "selected" : ""} key={record.id} onClick={() => setSoloRecords((current) => current.map((item) => ({ ...item, standard: item.id === record.id })))}><div><img src={record.image} alt={record.title} />{record.standard && <span>自分の定番</span>}</div><strong>{record.title}</strong><small>{record.choice}</small></button>)}</div><button className="primary-button full-button" disabled={!soloRecords.some((record) => record.standard)} onClick={() => setScreen("records")}>この一杯を定番に決める</button></main></>;
  };

  const RecordsScreen = () => <><Header title="自分の一杯帳" /><main className="content menu-content"><div className="page-intro"><small>師匠と試した、小さな工夫</small><h1>わたしの一杯</h1><p>名前も写真も、作った日のまま残っています。</p></div><div className="record-list">{soloRecords.map((record) => <button className="record-card" key={record.id} onClick={() => { setSelectedId(record.id); setScreen("review"); }}><div className="record-image"><img src={record.image} alt="" /><span className="mini-seal">{masters[record.master].name.charAt(0)}</span></div><div><small>{record.date} ・ {masters[record.master].name}</small><strong>{record.title}</strong><Meta flavor={record.flavor} category={record.category} />{record.standard && <b>自分の定番</b>}</div><span className="arrow">›</span></button>)}</div></main></>;

  const FamilyHome = () => <><Header title="家族の投稿" family action={<button className="family-header-action" onClick={() => setScreen("group")}><Icon name="user" size={18} />設定</button>} /><main className="content family-community-home">
    <section className="family-group-summary"><div className="family-group-icon"><Icon name="family" size={26} /></div><div><small>参加中のグループ</small><strong>{group.joined ? group.name : "グループに参加していません"}</strong><span>参加メンバー　智子・健太</span></div></section>
    <div className="family-feed-heading"><div><small>新しい順に表示</small><h1>家族のラーメン</h1></div><p>{personName(person)}として見ています</p></div>
    <div className="family-feed">{familyDishes.map((dish) => { const reactions = Object.entries(dish.reactions ?? {}).filter(([, people]) => people.length); return <button className="family-feed-card" key={dish.id} onClick={() => { setSelectedId(dish.id); setScreen("familyDetail"); }}><img src={dish.image} alt={dish.title} /><div className="family-feed-copy"><div className="family-post-meta"><span>{personName(dish.maker)}</span><time>{dish.registeredAt || dish.date}</time>{dish.kind === "signature" && <b>お気に入り</b>}</div><h2>{dish.title}</h2>{dish.note && <p>「{dish.note}」</p>}<div className="family-feed-reactions"><span className="family-feed-reaction-summary">{reactions.length ? reactions.map(([label, people]) => <i key={label}>{label} {people.length}</i>) : "リアクションはまだありません"}</span><b>投稿を見る　›</b></div></div></button>; })}</div>
  </main></>;

  const FamilyDetail = () => selectedFamily ? <><Header title="投稿の詳細" family /><main className="family-detail-simple"><div className="family-detail-photo"><img src={selectedFamily.image} alt={selectedFamily.title} /></div><div className="content family-detail-body"><div className="family-detail-author"><div className="family-avatar">{personName(selectedFamily.maker).charAt(0)}</div><div><strong>{personName(selectedFamily.maker)}</strong><span>{selectedFamily.registeredAt || selectedFamily.date}{selectedFamily.location ? ` ・ ${selectedFamily.location}` : ""}</span></div>{selectedFamily.kind === "signature" && <b>お気に入り</b>}</div><h1>{selectedFamily.title}</h1><Meta flavor={selectedFamily.flavor} category={selectedFamily.category} />{selectedFamily.score && <><p className="solo-score">{selectedFamily.sourceId?.startsWith("training:") ? "修行の参考点" : "自己評価"} <strong>{selectedFamily.score}点</strong></p>{selectedFamily.sourceId?.startsWith("training:") && <p className="scoring-note">入力内容から算出した参考値です。写真・調理の出来・味・香りは評価していません。</p>}</>}{selectedFamily.note && <p className="family-detail-note">「{selectedFamily.note}」</p>}{selectedFamily.supreme && <section className="family-supreme-composition"><small>{personName(selectedFamily.maker)}の一杯の構成</small><dl>{supremeRows.slice(0, 8).map(([field, label]) => <div key={field}><dt>{label}</dt><dd>{selectedFamily.supreme?.[field] || "未定"}</dd></div>)}</dl><button onClick={() => { const idea = `${personName(selectedFamily.maker)}の一杯から：${selectedFamily.supreme?.aromaticOil || selectedFamily.supreme?.commitment}`; setNextSupremeIdeas((current) => current.includes(idea) ? current : [idea, ...current]); }}>気になった工夫を、自分の候補に保存する</button></section>}<section className="family-reactions"><h2>気持ちを伝える</h2><p>{personName(person)}として選べます。もう一度押すと取り消せます。</p><div>{reactionLabels.map((label) => { const people = selectedFamily.reactions?.[label] ?? []; return <button className={people.includes(person) ? "selected" : ""} key={label} onClick={() => toggleReaction(selectedFamily.id, label)}><ReactionIllustration label={label} /><span className="reaction-copy"><strong>{label}</strong><small>{people.length ? people.map(personName).join("、") : "まだありません"}</small></span></button>; })}</div></section><button className="family-favorite-button" onClick={() => toggleSignature(selectedFamily.id)}>{selectedFamily.kind === "signature" ? "お気に入りから外す" : "家族のお気に入りに登録する"}</button><button className="outline-button family-back-button" onClick={() => setScreen("family")}>家族の投稿一覧へ戻る</button></div></main></> : null;

  const GroupScreen = () => <><Header title="グループ設定" family /><main className="content family-settings"><div className="page-intro"><small>家族とつながる</small><h1>グループ設定</h1><p>参加中のグループと、招待に必要な情報を確認できます。</p></div>{group.joined && <section className="settings-card active-group-card"><div className="settings-card-heading"><Icon name="family" size={26} /><div><small>現在のグループ</small><h2>{group.name}</h2><p>参加メンバー　智子・健太</p></div></div><div className="invite-code-row"><div><small>招待コード</small><code>{group.code}</code></div><button onClick={() => { navigator.clipboard?.writeText(group.code); setInviteCopied(true); }}>{inviteCopied ? "コピーしました" : "コードをコピー"}</button></div></section>}<section className="settings-card demo-person-card"><div><small>展示用の利用者切り替え</small><h2>現在：{personName(person)}</h2><p>家族それぞれの見え方とリアクションを確認できます。</p></div><button onClick={() => { setPerson(person === "tomoko" ? "kenta" : "tomoko"); setInviteCopied(false); }}><Icon name="user" size={19} />{person === "tomoko" ? "健太に切り替える" : "智子に切り替える"}</button></section><section className="settings-card"><h2>新しいグループを作る</h2><p>家族にわかりやすい名前を入力してください。</p><label className="field-label">グループ名<input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="例：山岡家の麺仲間" /></label><button className="primary-button full-button" disabled={!groupName.trim()} onClick={() => { setGroup({ name: groupName.trim(), code: `MENKA-${String(Date.now()).slice(-4)}`, joined: true }); setGroupName(""); setInviteCopied(false); }}>この名前で作成する</button></section><section className="settings-card"><h2>招待コードで参加する</h2><p>家族から届いたコードを入力してください。</p><label className="field-label">招待コード<input value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} placeholder="MENKA-0000" /></label><button className="outline-button" disabled={!inviteCode.trim()} onClick={() => { setGroup({ name: "招待された家族の麺仲間", code: inviteCode.trim(), joined: true }); setInviteCode(""); setInviteCopied(false); }}>このグループに参加する</button></section></main></>;

  const SharePrompt = () => {
    if (!pendingShare) return null;
    const isQuick = pendingShare.kind === "quick";
    const record = isQuick ? quickRamens.find((item) => item.id === pendingShare.id) : soloRecords.find((item) => item.id === pendingShare.id);
    const share = () => {
      if (isQuick) {
        const quick = quickRamens.find((item) => item.id === pendingShare.id);
        if (quick) upsertQuickShare(quick);
      } else {
        const solo = soloRecords.find((item) => item.id === pendingShare.id);
        if (solo) shareSolo(solo);
      }
      setPendingShare(null);
    };
    return <div className="share-prompt-backdrop" role="presentation"><section className="share-prompt" role="dialog" aria-modal="true" aria-labelledby="share-prompt-title"><div className="share-prompt-mark"><Icon name="family" size={28} /></div><small>{record?.title || "登録した一杯"}</small><h2 id="share-prompt-title">{isQuick ? "この一杯を家族にも共有しますか？" : "この一杯を家族にも見てもらいますか？"}</h2><p>{isQuick ? "作ったラーメンを家族の投稿に載せて、みんなに見てもらうことができます。" : "今回の試作を家族の投稿に共有できます。自分だけの記録として残すこともできます。"}</p><button className="primary-button" onClick={share}>家族に共有する</button><button className="outline-button" onClick={() => setPendingShare(null)}>自分だけの記録にする</button><span>自分の記録は、どちらを選んでも残ります。</span></section></div>;
  };

  return <div className="app-shell"><div className="phone" ref={phoneRef}>
    {screen === "title" && Title()}{screen === "soloHome" && SoloHome()}{screen === "supreme" && SupremeScreen()}{screen === "supremeEdit" && SupremeEditor({ prototype: false })}{screen === "supremePrototype" && SupremeEditor({ prototype: true })}{screen === "supremeCompare" && SupremeCompare()}{screen === "supremeHistory" && SupremeHistory()}{screen === "goal" && GoalScreen()}{screen === "workshop" && WorkshopScreen()}{screen === "masters" && MastersScreen()}{screen === "task" && TaskScreen()}{screen === "register" && RegisterScreen()}{screen === "complete" && CompleteScreen()}{screen === "review" && ReviewScreen()}{screen === "records" && RecordsScreen()}{screen === "compare" && CompareScreen()}{screen === "quickCreate" && QuickCreate()}{screen === "quickAlbum" && QuickAlbum()}{screen === "training" && TrainingHome()}{screen === "trainingDetail" && TrainingDetail()}{screen === "trainingSubmit" && TrainingSubmit()}{screen === "trainingResult" && TrainingResult()}{screen === "trainingRecords" && TrainingRecords()}{screen === "family" && FamilyHome()}{screen === "familyDetail" && FamilyDetail()}{screen === "group" && GroupScreen()}
    {screen !== "title" && <nav className="mode-dock" aria-label="モード切り替え"><button className={!["family", "familyDetail", "group"].includes(screen) ? "active" : ""} onClick={openSolo}><Icon name="bowl" size={17} />一人</button><button ref={(node) => { tutorialTargets.current[3] = node; }} className={["family", "familyDetail", "group"].includes(screen) ? "active" : ""} onClick={() => setScreen("family")}><Icon name="family" size={17} />みんな</button></nav>}
    {tutorialActive && screen === "soloHome" && TutorialTour()}
    {pendingShare && SharePrompt()}
  </div></div>;
}
