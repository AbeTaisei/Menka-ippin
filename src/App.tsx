import { CSSProperties, ChangeEvent, ReactNode, useLayoutEffect, useEffect, useRef, useState } from "react";
import { ChapterIcon, chapters, stages, type Chapter } from "./TourChapter";


type Screen = "overview" | "lesson" | "myBowl" | "exhibitShare" | "title" | "soloHome" | "supreme" | "supremeEdit" | "supremePrototype" | "supremeCompare" | "supremeHistory" | "goal" | "workshop" | "masters" | "task" | "register" | "complete" | "review" | "records" | "compare" | "quickCreate" | "quickAlbum" | "training" | "trainingDetail" | "trainingSubmit" | "trainingResult" | "trainingRecords" | "family" | "familyDetail" | "group";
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
type PendingShare = { kind: "solo"; id: string } | null;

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
  { id: "egg", title: "夜更かしたまご", image: "images/yofukashi-tamago.png", flavor: "醤油", category: "カップラーメン部門", note: "溶き卵を加えた夜食", maker: "kenta", date: "昨夜", registeredAt: "5月24日 23:18", kind: "prototype", reactions: {} },
  { id: "sudachi", title: "すだち香る塩ラーメン", image: "images/sudachi-ramen.png", flavor: "塩", category: "一般部門", note: "徳島のすだちを添えた一杯", maker: "tomoko", date: "5月21日", registeredAt: "5月21日 12:40", kind: "signature", score: 90, reactions: {} },
  { id: "yakitori", title: "昨日の焼き鳥しょうゆ", image: "images/yakitori-ramen.jpg", flavor: "醤油", category: "一般部門", note: "残った焼き鳥を使った一杯", maker: "tomoko", date: "5月18日", registeredAt: "5月18日 19:22", kind: "prototype", reactions: { "これはうまそう！": ["kenta"] } },
];

const emptyDraft: Draft = { master: "hana", choice: "", photo: "", title: "", flavor: "塩", category: "カップラーメン部門", note: "", reflection: "", goal: "", soup: "", noodle: "", toppings: [], location: "", targetSoup: "", targetTraits: [], priorities: [], otherTrait: "", materials: "", amounts: "", method: "", impression: "", improvement: "" };
function mergeIngredients<T extends SupremeCup>(cup: T): T {
  if (!cup.toppings) return cup;
  const parts = [cup.ingredients, cup.toppings].flatMap(value => (value || "").split("・"))
    .map(value => value.trim()).filter(value => value && value !== "なし");
  return { ...cup, ingredients: [...new Set(parts)].join("・") || "なし", toppings: "" };
}
const initialSupremeCup: SupremeCup = {
  id: "supreme-demo-1",
  generation: 1,
  title: "いつものすだち塩ラーメン",
  image: "images/sudachi-ramen.png",
  date: "5月24日",
  soup: "あっさり鶏だし塩",
  noodle: "細めのストレート麺・かため",
  chashu: "なし",
  ingredients: "半熟卵・メンマ・焼きのり1枚",
  toppings: "",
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
const stamps = [
  ["食べてみたい！","食べたい","😋"], ["これはうまそう！","うまそう","🤤"],
  ["個人的に好き！","大好き","😍"], ["至高候補！","至高","👑"],
  ["おかわり！","おかわり","🍜"], ["お見事！","お見事","👏"],
  ["まねしたい！","まねしたい","📝"], ["彩りが素敵！","彩りが素敵","🌸"],
  ["温まるね","温まる","♨️"], ["本格派！","本格派","🏅"],
  ["元気が出る！","元気出る","💪"], ["ありがとう！","ありがとう","💐"],
] as const;

const trainingChallenges: TrainingChallenge[] = [
  { id: "sudachi", title: "すだち香る塩ラーメン", image: "images/sudachi-ramen.png", master: "gen", difficulty: "初級", ingredients: ["塩ラーメン", "すだち", "ねぎ"], focus: "すだちの薄さと重なり、ねぎとの彩り", message: "すだちの爽やかさを生かした一杯だ。どうすればこの見た目に近づけるか、考えてみよう！", hints: ["すだちは薄く切って少しずつ重ねると、見本に近づくぞ", "香りは写真では分からない。食べたときに自分の言葉で確かめよう", "すだちがなければ、レモンでも気軽に試せるよ"] },
  { id: "sesame", title: "香ばしいごま油ねぎラーメン", image: "images/negi-yoseru.png", master: "hana", difficulty: "初級", ingredients: ["カップラーメン", "刻みねぎ", "ごま油"], focus: "ねぎを片側に寄せた余白のある盛り付け", message: "ねぎをどこに置くかで、一杯の顔が変わるよ。見本の余白にも注目してね。", hints: ["ねぎは水気を切ってから、片側にふんわり寄せてみよう", "ごま油は少量から。香りの変化は食べた本人が確かめてね", "白ごまを少し加えると、見た目のリズムが生まれるよ"] },
  { id: "yakitori", title: "焼き鳥しょうゆラーメン", image: "images/yakitori-ramen.jpg", master: "maki", difficulty: "初級", ingredients: ["しょうゆラーメン", "焼き鳥", "ねぎ"], focus: "身近な惣菜を主役に見せる配置", message: "昨日の一本だって立派な主役。家にあるもので、見本のまとまりを再現してみよう。", hints: ["焼き鳥は串から外し、向きをそろえると盛り付けやすいよ", "たれは最初から全部入れず、味を見ながら使おう", "焼き鳥がなければ、蒸し鶏やハムでも試せるよ"] },
  { id: "egg-miso", title: "半熟卵の濃厚味噌ラーメン", image: "images/yofukashi-tamago.png", master: "gen", difficulty: "中級", ingredients: ["味噌ラーメン", "半熟卵", "ねぎ"], focus: "卵の断面と濃いスープの対比", message: "卵の断面をきれいに見せると、濃厚な一杯の中心が決まるぞ。", hints: ["卵は糸を使って切ると断面を整えやすいぞ", "味の濃さは見た目では判断できないから、少しずつ調整しよう", "卵は食べる直前にそっと置こう"] },
  { id: "corn", title: "バター香るコーンラーメン", image: "images/vegetable-ramen.jpg", master: "maki", difficulty: "中級", ingredients: ["味噌ラーメン", "コーン", "バター"], focus: "黄色い具材を中央にまとめる構成", message: "冷凍コーンでも大丈夫。身近な材料を、食べたくなる色にまとめよう。", hints: ["コーンは中央に高さを出すと主役に見えるよ", "バターは写真を撮る直前に置くと形が残りやすいよ", "コーンがなければ、細切りの黄パプリカも使えるね"] },
  { id: "spicy", title: "ピリ辛肉味噌ラーメン", image: "images/negi-chirasu.png", master: "gen", difficulty: "中級", ingredients: ["味噌ラーメン", "肉味噌", "ねぎ"], focus: "肉味噌を中心にした高さと色のまとまり", message: "辛さは自分の好みでいい。見本の高さと色の組み合わせを観察してみよう。", hints: ["肉味噌は中央に小さな山を作るように置こう", "辛さは写真では分からない。無理せず少量から試そう", "最後にねぎを添えると色が引き締まるぞ"] },
  { id: "chashu", title: "自家製チャーシューしょうゆラーメン", image: "images/yakitori-ramen.jpg", master: "gen", difficulty: "上級", ingredients: ["しょうゆラーメン", "チャーシュー", "ねぎ"], focus: "肉の厚みをそろえた扇形の盛り付け", message: "切る厚みと並べる向きまで意識して、一杯の迫力を作ってみよう。", hints: ["チャーシューの厚みをそろえると並びが整うぞ", "煮汁の味は少しずつ調整しよう", "中心を少し重ねると扇形を作りやすい"] },
  { id: "tanmen", title: "彩り豊かな野菜タンメン", image: "images/vegetable-ramen.jpg", master: "hana", difficulty: "上級", ingredients: ["塩ラーメン", "季節の野菜", "きくらげ"], focus: "色の異なる野菜を重ねた立体感", message: "色と高さを意識して、どこから見ても楽しい野菜の山を作ろう。", hints: ["同じ色が隣り合わないように盛ると華やかになるよ", "火の通りにくい野菜から順に調理しよう", "器のふちを少し見せると、山盛りでも整って見えるよ"] },
  { id: "aroma", title: "特製香味油のラーメン", image: "images/sudachi-ramen.png", master: "maki", difficulty: "上級", ingredients: ["しょうゆラーメン", "香味油", "香味野菜"], focus: "透明な油の輪と薬味の細かな配置", message: "香味油は少しずつ。見た目と、自分で確かめた食後の印象を両方残そう。", hints: ["油は小さなスプーンで数か所に落としてみよう", "香りは写真だけでは分からないから、食後の感想を残そう", "焦がしねぎの油なら身近な材料でも作れるよ"] },
];
const initialTrainingAttempts: TrainingAttempt[] = [
  { id: "demo-training-1", challengeId: "sesame", image: "images/negi-yoseru.png", ingredients: "カップラーメン、刻みねぎ、ごま油", effort: "ねぎを片側に寄せた", impression: "いつもの一杯より見た目がまとまった", score: 82, date: "5月12日", review: "ねぎを寄せた構図が見本に近いね。香りの感じ方は、あなたの感想として大切に残そう。", good: "ねぎの位置と器の余白", next: "ねぎの高さをもう少しそろえる" },
  { id: "demo-training-2", challengeId: "yakitori", image: "images/yakitori-ramen.jpg", ingredients: "しょうゆラーメン、焼き鳥、ねぎ", effort: "焼き鳥の向きをそろえた", impression: "残りものでも満足できた", score: 84, date: "5月19日", review: "焼き鳥の向きがそろって、主役がよく見える一杯だね。味は写真から決めず、あなたの感想を記録したよ。", good: "焼き鳥を見やすく並べたこと", next: "ねぎを細かく切って彩りを整える" },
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
  const [screen, showScreen] = useState<Screen>("title");
  const [cue, setCue] = useState(false);
  const inLesson = screen === "lesson";
  const [demoDraft, setDemoDraft] = useState<TrainingDraft>(emptyTrainingDraft);
  const [demoAttempts, setDemoAttempts] = useState<TrainingAttempt[]>([]);
  const [chosenCup, setChosenCup] = useState<SupremeCup | null>(null);
  const inWorkshop = screen === "myBowl";
  const [stampMessage, setStampMessage] = useState("");
  const chapter = stages.find(stage => stage === screen);

  const setScreen = (next: Screen) => {
    if (next === screen) return;
    const stage = stages.find(item => item === next);
    setCue(!!stage && (!chapter || stages.indexOf(stage) > stages.indexOf(chapter)));
    setStampMessage("");
    showScreen(next);
  };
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
  const [ordinaryAttempts, setTrainingAttempts] = useState<TrainingAttempt[]>(initialTrainingAttempts);
  const [ordinaryDraft, setOrdinaryDraft] = useState<TrainingDraft>(emptyTrainingDraft);
  const [ordinaryTrainingId, setSelectedTrainingId] = useState("sudachi");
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

      const saved = localStorage.getItem("menka-experience-v4");
      if (saved) {
        const data = stripUploadedImages(JSON.parse(saved));
        setSoloRecords(data.soloRecords ?? []);
        setFamilyDishes((data.familyDishes ?? initialFamily).map((dish: FamilyDish) => dish.supreme ? { ...dish, supreme: mergeIngredients(dish.supreme) } : dish));
        setDraft(normalizeDraft(data.draft ?? {}));
        setSavedDrafts((data.savedDrafts ?? []).map((item: Draft) => normalizeDraft(item)));
        setGoals(data.goals ?? []);
        setGoalPlans(data.goalPlans ?? []);
        setLearnedTips(data.learnedTips ?? []);
        setQuickRamens(data.quickRamens ?? []);
        setTrainingAttempts(data.trainingAttempts ?? initialTrainingAttempts);
        setOrdinaryDraft({ ...emptyTrainingDraft, ...(data.trainingDraft ?? {}) });
        const storedSupremeCups = data.supremeCups ?? [initialSupremeCup];
        setSupremeCups(storedSupremeCups.map(mergeIngredients));
        setCurrentSupremeId(data.currentSupremeId ?? storedSupremeCups[storedSupremeCups.length - 1]?.id ?? initialSupremeCup.id);
        setSupremeTrials((data.supremeTrials ?? []).map(mergeIngredients));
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
      const tooltipHeight = 250;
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
    window.addEventListener("scroll", updateTarget);
    return () => { window.removeEventListener("resize", updateTarget); window.removeEventListener("scroll", updateTarget); };
  }, [screen, tutorialActive, tutorialStep]);

  useEffect(() => {
    if (hydrated) {
      const experience = stripUploadedImages({ soloRecords, familyDishes, draft, savedDrafts, goals, goalPlans, learnedTips, quickRamens, trainingAttempts: ordinaryAttempts, trainingDraft: ordinaryDraft, supremeCups, currentSupremeId, supremeTrials, nextSupremeIdeas, rememberedTips, group });
      localStorage.setItem("menka-experience-v4", JSON.stringify(experience));
    }
  }, [hydrated, soloRecords, familyDishes, draft, savedDrafts, goals, goalPlans, learnedTips, quickRamens, ordinaryAttempts, ordinaryDraft, supremeCups, currentSupremeId, supremeTrials, nextSupremeIdeas, rememberedTips, group]);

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
      setOrdinaryDraft((current) => ({ ...current, photo: "" }));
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

  const latestSolo = soloRecords[0];
  const trainingDraft = chapter ? demoDraft : ordinaryDraft;
  const setTrainingDraft = chapter ? setDemoDraft : setOrdinaryDraft;
  const trainingAttempts = chapter ? demoAttempts : ordinaryAttempts;
  const selectedTrainingId = chapter ? demoDraft.challengeId : ordinaryTrainingId;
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

  const [fromAlbum, setFromAlbum] = useState(false);
  const trainingSteps: Partial<Record<Screen, string>> = {
    training: "修行 1/3 ・ 選ぶ", trainingDetail: "修行 2/3 ・ 作る",
    trainingSubmit: "修行 2/3 ・ 提出", trainingResult: "修行 3/3 ・ 結果",
    trainingRecords: "修行 ・ 履歴",
  };
  const section = screen.startsWith("training") ? "修行"
    : ["family", "familyDetail", "group"].includes(screen) || (["task", "register"].includes(screen) && !draft.choice) ? "家族"
    : screen.startsWith("quick") ? "アルバム" : "ホーム";

  const goBack = () => {
    const map: Partial<Record<Screen, Screen>> = {
      soloHome: "title", supreme: "soloHome", supremeEdit: "supreme", supremePrototype: "supreme", supremeCompare: "supremePrototype", supremeHistory: "supreme", goal: "soloHome", workshop: "soloHome", masters: "soloHome", task: !draft.choice ? "family" : draft.freeform ? "workshop" : "masters", register: "task", complete: "register", review: "records",
      records: "soloHome", compare: "review", family: "soloHome",
      familyDetail: "family", group: "family",
      training: "soloHome", trainingDetail: "training", trainingSubmit: "trainingDetail", trainingResult: "training", trainingRecords: "training",
      quickCreate: fromAlbum ? "quickAlbum" : "soloHome", quickAlbum: "soloHome",
    };
    setScreen(map[screen] ?? "soloHome");
  };

  useLayoutEffect(() => { window.scrollTo(0, 0); }, [screen]);

  const Header = ({ title, family = false, action }: { title: string; family?: boolean; action?: ReactNode }) => (
    <header className={family ? "topbar family-topbar" : "topbar"}>
      <button className={family ? "icon-button family-header-back" : "icon-button"} onClick={goBack} aria-label="戻る"><Icon name="back" />{family && <span>戻る</span>}</button>
      <div className="header-title"><small>{trainingSteps[screen] ?? (screen.startsWith("supreme") ? "ホーム › レシピの改良" : section === "家族" ? "家族 ・ 体験版" : section === "アルバム" ? "一杯の記録" : "ホーム")}</small><strong>{title}</strong></div>
      {action ?? (guide ? helpButton : <div className="header-spacer" />)}
    </header>
  );

  const openSolo = () => {
    setScreen("soloHome");
    if (!draft.choice && latestSolo) setDraft((d) => ({ ...d, master: latestSolo.master }));
  };

  const startChoice = (master: MasterId, choice: string) => {
    setDraft((current) => ({ ...current, master, choice }));
    setScreen("task");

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
    const base = inWorkshop ? starter : currentSupreme ?? emptySupremeCup;
    setSupremeForm({ ...base, id: prototype ? `prototype-${Date.now()}` : base.id });
    if (prototype) {
      setSupremePrototype({ ...base, id: `prototype-${Date.now()}`, baseId: base.id, reflection: "", generation: base.generation });
      if (inWorkshop) move(5);
      else setScreen("supremePrototype");
    } else {
      setScreen("supremeEdit");
    }

  };

  const saveSupremeProfile = () => {
    if (!supremeForm.title.trim() || !supremeForm.image) return;
    const next = {
      ...supremeForm,
      id: supremeForm.id || `supreme-${Date.now()}`,
      title: supremeForm.title.trim(),
      date: supremeForm.date || new Date().toLocaleDateString("ja-JP"),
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
      date: new Date().toLocaleDateString("ja-JP"),
      baseId: supremePrototype.baseId,
      reflection: supremePrototype.reflection.trim(),
    };
    setSupremePrototype(next);
    if (inWorkshop) { move(6); return; }
    setSupremeTrials((current) => [next, ...current.filter((item) => item.id !== next.id)]);
    setScreen("supremeCompare");

  };

  const promoteSupremePrototype = () => {
    if (!supremePrototype) return;
    const next: SupremeCup = {
      ...supremePrototype,
      id: `supreme-${Date.now()}`,
      generation: Math.max(0, ...supremeCups.map((item) => item.generation)) + 1,
      reason: supremePrototype.reflection || "試作を食べ比べて、今の好みに近いと感じたため",
      date: new Date().toLocaleDateString("ja-JP"),
    };
    delete (next as Partial<SupremePrototype>).reflection;
    delete (next as Partial<SupremePrototype>).baseId;
    if (inWorkshop) { setChosenCup({ ...next, generation: 2 }); move(7); return; }
    setSupremeCups((current) => [...current, next]);
    setCurrentSupremeId(next.id);
    setNextSupremeIdeas((current) => current.filter((item) => !next.aromaticOil.includes("ごま油") || !item.includes("ごま油")));
    setShareUpdatePrompt(familyDishes.some((dish) => dish.sourceId === "supreme-current"));
    setScreen("supreme");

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
      date: new Date().toLocaleDateString("ja-JP"),
      registeredAt: new Date().toLocaleString("ja-JP", { dateStyle: "short", timeStyle: "short" }),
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
    if ((!quickDraft.id && !quickDraft.image) || !quickDraft.title.trim()) return;
    const item = { ...quickDraft, id: quickDraft.id || `quick-${Date.now()}`, title: quickDraft.title.trim(), note: quickDraft.note.trim(), date: quickDraft.date || new Date().toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" }) };
    setQuickRamens((current) => [item, ...current.filter((record) => record.id !== item.id)]);
    if (item.shared) upsertQuickShare(item);
    setSavedQuickId(item.id);
    setQuickDraft(emptyQuickRamen);
    setScreen("quickAlbum");
  };

  const applyGoalPlan = (plan: GoalPlan) => {
    setDraft((current) => ({ ...current, goal: plan.name, targetSoup: plan.soup, soup: plan.soup, flavor: flavorFromSoup(plan.soup, current.flavor), targetTraits: plan.traits, priorities: plan.priorities, otherTrait: plan.otherTrait }));
  };

  const startTraining = (challenge: TrainingChallenge) => {
    if (inLesson) {
      setDemoDraft({ ...emptyTrainingDraft, challengeId: challenge.id, ingredients: challenge.ingredients.join("、"), photo: challenge.image });
      move(1);
      return;
    }
    setSelectedTrainingId(challenge.id);
    setTrainingDraft({ ...emptyTrainingDraft, challengeId: challenge.id, ingredients: challenge.ingredients.join("、") });
    setScreen("trainingDetail");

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
      date: new Date().toLocaleDateString("ja-JP"),
      review: "この点数は入力内容から算出した参考値です。写真・調理の出来・味・香りは採点していません。",
      good: selectedTraining.focus,
      next: selectedTraining.hints[0].replace(/[。ぞよね]$/, ""),
    };
    if (inLesson) {
      setDemoAttempts(current => [attempt, ...current]);
      setChosenCup(null);
      move(3);
      return;
    }
    setTrainingAttempts((current) => [attempt, ...current]);
    setScreen("trainingResult");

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
      date: new Date().toLocaleDateString("ja-JP"),
      registeredAt: new Date().toLocaleString("ja-JP", { dateStyle: "short", timeStyle: "short" }),
      kind: "prototype",
      score: latestTrainingAttempt.score,
      reactions: {},
    };
    setFamilyDishes((current) => [dish, ...current]);
    setTrainingAttempts((current) => current.map((item) => item.id === latestTrainingAttempt.id ? { ...item, shared: true } : item));
  };

  const useSample = () => {
    const sample = draft.master === "maki" && draft.choice.includes("焼き鳥") ? "images/yakitori-ramen.jpg" : draft.master === "hana" && draft.choice.includes("散ら") ? "images/negi-chirasu.png" : "images/negi-yoseru.png";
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
      note: draft.note.trim(), date: new Date().toLocaleString("ja-JP", { dateStyle: "short", timeStyle: "short" }), master: draft.master, choice: draft.choice,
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

  };

  const addFamilyDish = () => {
    if (!draft.photo || !draft.title.trim()) return;
    const dish: FamilyDish = {
      id: `family-${Date.now()}`, title: draft.title.trim(), image: draft.photo, flavor: draft.flavor,
      category: draft.category, note: draft.note.trim(), maker: person, date: new Date().toLocaleDateString("ja-JP"),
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

  const [page, setPage] = useState(0);
  const [shared, setShared] = useState<string[]>([]);
  const [marks, setMarks] = useState<string[]>([]);
  const move = (index: number) => {
    setPage(index);
    setStampMessage("");
    setScreen(index < 4 ? "lesson" : index < 8 ? "myBowl" : "exhibitShare");
  };
  useLayoutEffect(() => { if (chapter) window.scrollTo(0, 0); }, [page, chapter]);
  const score = demoAttempts[0]?.score ?? 0;
  const starter: SupremeCup = {
    ...emptySupremeCup, id: "museum-base", generation: 1, date: "展示用の見本",
    title: "休日のたまごラーメン", image: "images/yofukashi-tamago.png",
    soup: "醤油", noodle: "細麺", ingredients: "卵・ねぎ", chashu: "なし",
    aromaticOil: "なし", finish: "溶き卵をふんわり仕上げる", commitment: "ほっとするやさしい味",
  };
  const finalCup = chosenCup ?? starter;
  const bowls = [
    { id: "lesson", label: "師匠との一杯", name: selectedTraining.title, image: demoAttempts[0]?.image || selectedTraining.image, note: "修行の参考点 " + score + "点" },
    { id: "mine", label: "私の一杯", name: finalCup.title, image: finalCup.image,
      note: [finalCup.soup, finalCup.noodle, finalCup.aromaticOil, finalCup.finish].filter(value => value && value !== "なし").join(" ・ ") || "私のレシピ" },
  ];
  const posted = bowls.filter(bowl => shared.includes(bowl.id));
  const example: FamilyDish = {
    ...(initialFamily.find(dish => bowls.every(bowl => bowl.image !== dish.image)) ?? initialFamily[0]),
    maker: person === "tomoko" ? "kenta" : "tomoko", date: "展示例", registeredAt: "家族の投稿例",
    score: undefined, kind: "prototype",
    reactions: Object.fromEntries(marks.map(mark => [mark, [person]])),
  };
  const exhibitPosts: FamilyDish[] = [example, ...posted.map((bowl): FamilyDish => ({
    id: "exhibit-" + bowl.id, title: bowl.name, image: bowl.image, maker: person,
    date: "たった今", note: bowl.note, flavor: "その他", category: "一般部門",
  }))];
  const bowlCard = (bowl: typeof bowls[number]) => <div className="posted-bowl" key={bowl.id}>
    <img src={bowl.image} alt="" /><div><small>{bowl.label}</small><strong>{bowl.name}</strong><p>{bowl.note}</p></div>
  </div>;

  const StampTray = (dish: FamilyDish) => <section className="ink-tray">
    <h2>{personName(dish.maker)}さんにスタンプを送ろう</h2>
    <p role="status">{stampMessage || "好きな絵柄をタップ。もう一度押すと取り消せます。"}</p>
    <div className="ink-grid">{stamps.map(([label,short,icon]) => {
      const people = dish.reactions?.[label] ?? [];
      const active = people.includes(person);
      return <button key={label} aria-label={label} aria-pressed={active} onClick={() => {
        if (chapter) setMarks(current => active ? current.filter(mark => mark !== label) : [...current, label]);
        else toggleReaction(dish.id, label);
        setStampMessage(active ? "「" + short + "」を取り消しました" : personName(dish.maker) + "さんに「" + short + "」を送りました" + (chapter ? "（体験）" : ""));
      }}><span aria-hidden="true">{icon}</span>{short}{people.length > 0 && <b>{people.length}</b>}</button>;
    })}</div>
    <div className="ink-paper">{stamps.map(([label,short,icon]) => {
      const people = dish.reactions?.[label] ?? [];
      return people.length ? <div key={label}><span>{icon} {short}</span><small>{people.map(personName).join("・")}</small></div> : null;
    })}</div>
  </section>;

  const tabs = [["ホーム", "bowl", "soloHome"], ["アルバム", "book", "quickAlbum"], ["修行", "sparkle", "training"], ["みんな", "family", "family"]] as const;
  const tabIndex = tabs.findIndex(tab => tab[2] === screen);
  const swipe = useRef<{ x: number; y: number; scroll: number; index: number; peak: number } | null>(null);
  const startSwipe = (event: React.TouchEvent<HTMLDivElement>) => {
    swipe.current = null;
    if (tabIndex < 0 || event.touches.length !== 1 || tutorialActive || pendingShare || helpRef.current?.open) return;
    if ((event.target as Element).closest("input,textarea,select,dialog,[contenteditable],.mode-dock,.context-help,.rank-help")) return;
    const { clientX: x, clientY: y } = event.touches[0];
    const rect = event.currentTarget.getBoundingClientRect();
    if (x - rect.left < 28 || rect.right - x < 28) return;
    swipe.current = { x, y, scroll: window.scrollY, index: tabIndex, peak: 0 };
  };
  const trackSwipe = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = swipe.current;
    if (!start) return;
    const finger = event.touches[0] ?? event.changedTouches[0];
    const dx = finger.clientX - start.x;
    const dy = Math.abs(finger.clientY - start.y);
    if (event.touches.length > 1 || dy > 30 || (dy > 10 && dy * 2 > Math.abs(dx)) ||
        Math.abs(window.scrollY - start.scroll) > 4 || Math.abs(dx) + 18 < start.peak) {
      swipe.current = null;
      return;
    }
    start.peak = Math.max(start.peak, Math.abs(dx));
    if (event.type !== "touchend") return;
    swipe.current = null;
    if (start.index !== tabIndex || event.touches.length || Math.abs(dx) < Math.max(82, event.currentTarget.clientWidth * .25) || Math.abs(dx) < dy * 4) return;
    const destination = tabs[tabIndex + (dx < 0 ? 1 : -1)];
    if (destination) destination[2] === "soloHome" ? openSolo() : setScreen(destination[2]);
  };

  const previewRef = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<{src: string; title: string} | null>(null);
  const rankRef = useRef<HTMLDialogElement>(null);
  const [requiredRank, setRequiredRank] = useState(1);
  const viewPhoto = (src: string, title: string) => <button type="button" className="view-photo" aria-label={title + "の写真全体を見る"} aria-haspopup="dialog" onClick={() => {
    setPreview({src, title});
    previewRef.current?.showModal();
  }} />;
  const helpRef = useRef<HTMLDialogElement>(null);
  const guides = [
    ["初級の写真を選びましょう", "お題の写真は師匠の完成見本です。暗いカードはランクが上がると選べます。"],
    ["見本とヒントを確認", "写真の下に材料と注目するポイントがあります。ヒントボタンを押すたびにコツがひとつ増えます。全部読んでも減点されません。"],
    ["写真と食材は用意済みです", "通常は作った一杯を撮影します。展示ではそのまま提出できます。工夫は自分で書くか、見本の入力ボタンで試せます。感想は任意です。"],
    ["参考点の読み方", "基本78点に、食材名の一致ごとに3点、工夫の記入で2点が加わります。写真や味の評価ではありません。点数にかかわらず次に進めます。"],
    ["私の一杯とは", "くり返し作りたいレシピを改良する場所です。師匠のお題とは別に、何度でも食べたい自分の味を登録します。展示ではたまごラーメンを例に、試作と比較を体験できます。"],
    ["材料を変えて試作", "まずは「麺」の候補から太麺を選んでみましょう。名前や材料は直接入力もできます。変更しない項目はそのままで比較に進めます。"],
    ["二杯を比べる", "左が元の一杯、右が試作です。変更点を見て、試作を採用するか、もう少し直すか、元の一杯を残すか選びます。"],
    ["レシピの完成", "ここに表示されたレシピがあなたの一杯です。戻ると選び直せます。次の章では修行の一杯も別に選べます。"],
    ["共有する一杯を選択", "見せたい一杯を押してチェックを付けます。両方選んでも大丈夫です。取り消すときはもう一度押します。"],
    ["家族のページ", "上にある家族の投稿を開き、スタンプで感想を伝えましょう。自分の投稿はタップすると削除できます。実際には送信されません。"],
    ["スタンプの返し方", "絵柄を押すと下に印が残ります。複数選べて、同じ絵柄を押すと取り消せます。ひとつ以上選ぶとまとめに進めます。"],
    ["体験のあとに", "ホームから自分の写真で記録を始められます。展示中の試作やスタンプは通常の記録には保存されません。"],
  ];
  const regularGuide: Partial<Record<Screen,string[]>> = {
    training: guides[0], trainingDetail: guides[1], trainingResult: guides[3],
    trainingSubmit: ["一杯を提出する", "写真を撮るかアルバムから選び、使用した食材を確認します。工夫や感想は任意です。写真は再読み込みで消えます。"],
    trainingRecords: ["修行の記録", "お題ごとの参考点と工夫を振り返れます。展示用の見本記録も含まれます。"],
    supreme: ["私の一杯","お気に入りのレシピを試作し、元と比べて残す一杯を選びます。以前の一杯は履歴から確認できます。"], supremePrototype: guides[5], supremeCompare: guides[6],
    quickCreate: ["一杯を記録する", "写真と名前で記録できます。撮影した写真は再読み込みで消えますが、名前とメモはこのブラウザーに残ります。"],
    quickAlbum: ["アルバム", "記録を押すと名前やメモを編集できます。新しい一杯は上の登録ボタンから追加できます。"],
    family: ["みんなの投稿", "一杯を押して詳細を開き、スタンプを選びます。投稿はこのブラウザーだけで表示されます。"],
    familyDetail: ["スタンプ", "好きな絵柄を押して反応します。取り消すときは同じ絵柄をもう一度押してください。"],
  };
  const guide = chapter ? guides[page] : regularGuide[screen];
  const helpButton = <button className="context-help" onClick={() => helpRef.current?.showModal()} aria-haspopup="dialog">？ 使い方</button>;
  const Help = () => <dialog className="context-sheet" ref={helpRef} aria-labelledby="guide-title"
    onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <article><h2 id="guide-title">{guide?.[0]}</h2><p>{guide?.[1]}</p>
      {(inLesson || screen.startsWith("training")) && <>
        <h3>現在は「{ranks[rankIndex]}」・提出{trainingAttempts.length}回</h3>
        <p>「入門」は初級から始まります。点数ではなく、提出3回ごとに昇格。同じお題への再挑戦も数えます。</p>
        <ol>{ranks.map((rank,i) => <li key={rank} aria-current={rankIndex === i ? "step" : undefined}><span>{i*3}回</span><strong>{rank}</strong>{["初級から開始","中級が開く","上級が開く","全級に挑戦可能","最高ランク"][i]}</li>)}</ol>
        <p>{rankIndex < 4 && "次の「"+ranks[rankIndex+1]+"」まであと"+(nextRankAt-trainingAttempts.length)+"回。"}{inLesson ? "展示のランクは通常モードに引き継がれません。" : "通常モードには見本の修行記録も含まれます。"}</p>
      </>}
      <button className="primary-button" onClick={() => helpRef.current?.close()}>閉じて続ける</button>
    </article>
  </dialog>;

  const Exhibit = (step: Chapter) => <div className="museum guided" role="region" aria-label="展示体験">
    <header><button onClick={() => page ? move(page - 1) : setScreen("overview")}>‹ 戻る</button>
      <strong><ChapterIcon stage={step} />{page === 11 ? "まとめ" : (stages.indexOf(step)+1) + " / 3　" + chapters[step].title}</strong><button onClick={openSolo}>ホーム</button></header>
    <div className="chapter-line">{stages.map((item,i) => <i key={item} className={i <= stages.indexOf(step) ? "filled" : ""}/>)}</div>
    <div className="guide-line"><span>{guides[page][0]}</span>{helpButton}</div>
    {page === 0 && TrainingHome()}
    {page === 1 && TrainingDetail()}
    {page === 2 && TrainingSubmit()}
    {page === 3 && TrainingResult()}
    {page === 4 && SupremeScreen(starter)}
    {page === 5 && SupremeEditor({ prototype: true })}
    {page === 6 && SupremeCompare(starter)}
    {page === 7 && SupremeScreen(finalCup)}
    {page === 8 && <>
      <div className="chapter-heading"><h1>家族にどちらを見せますか？</h1></div>
      <p>一杯だけでも、両方でも選べます。</p>
      {bowls.map(bowl => <button key={bowl.id} className="tour-choice bowl-choice" aria-pressed={shared.includes(bowl.id)} onClick={() => setShared(items => items.includes(bowl.id) ? items.filter(id => id !== bowl.id) : [...items,bowl.id])}>{bowlCard(bowl)}<b>{shared.includes(bowl.id) ? "✓" : "＋"}</b></button>)}
      <p>展示用です。送信・保存はされません。</p>
      <button className="primary-button" disabled={!shared.length} onClick={() => move(9)}>{shared.length ? shared.length + "杯を家族に共有する" : "一杯を選んでください"}</button>
    </>}
    {page === 9 && FamilyHome()}
    {page === 10 && FamilyDetail(example)}
    {page === 11 && <>
      <div className="chapter-heading"><small>チュートリアル完了</small><h1>ここからは、あなたの一杯を。</h1></div>
      {bowlCard(bowls[1])}
      <div className="recipe-tip"><strong>今日の体験</strong><p>師匠との修行で{score}点。私の一杯は「{finalCup.title}」。{shared.length > 0 && "共有した一杯は" + shared.length + "杯です。"}</p></div>
      <p>{personName(example.maker)}の一杯に返したスタンプ</p>
      <div className="ink-paper">{stamps.filter(([label]) => marks.includes(label)).map(([label,short,icon]) => <div key={label}><span>{icon} {short}</span></div>)}</div>
      <p>休日のひと工夫が、次の楽しみや家族との会話のきっかけに。ここからは、あなた自身のラーメンを作ってみてください。</p>
      <button className="primary-button" onClick={openSolo}>体験を終えて、ホームへ →</button>
      <p>展示中の一杯やスタンプは通常の記録には残りません。</p>
    </>}
  </div>;

  const Overview = () => <main className="tour-overview">
    <header>
      <small>麺花一品</small>
      <h1>展示体験の流れ</h1>
      <p>見本の写真を使って進めます。</p>
    </header>
    <ol aria-label="体験の順番">{stages.map(stage => (
      <li key={stage}>
        <ChapterIcon stage={stage} />
        <div>
          <small>{chapters[stage].number}</small>
          <h2>{chapters[stage].title}</h2>
          <p>{chapters[stage].summary}</p>
        </div>
      </li>
    ))}</ol>
    <div className="tour-note">
      <p>調理・撮影・登録は不要です。</p>
      <p>投稿は実際には送信されません。</p>
    </div>
    <div className="tour-actions">
      <button className="primary-button" onClick={() => move(0)}>第一章をはじめる <span aria-hidden="true">→</span></button>
      <button className="museum-end" onClick={() => setScreen("title")}>タイトルに戻る</button>
    </div>
  </main>;

  const Title = () => <main className="cover">
    <div className="cover-art"><img src="images/sudachi-ramen.png" alt="" /><span aria-hidden="true"><i/><i/><i/></span></div>
    <div><h1>麺花一品</h1><small>めんかいっぴん</small>
      <p><strong>50代から、いつもの一杯を趣味に。</strong><br />師匠に学び、自分好みの一杯を作る。<br />家族とスタンプを交わすところまで、<br />見本の写真で体験できます。</p>
    </div>
    <div className="museum-entry"><button className="primary-button" onClick={() => { setDemoDraft(emptyTrainingDraft); setDemoAttempts([]); setChosenCup(null); setMarks([]); setShared([]); setScreen("overview"); }}>アプリを体験する <span aria-hidden="true">→</span></button><button className="museum-end" onClick={openSolo}>通常モードで自由に見る</button></div>
  </main>;

  const SoloHome = () => (
    <main className="welcome">
      <header><button className="brand" aria-label="タイトルへ戻る" onClick={() => setScreen("title")}><strong>麺花一品</strong></button><button onClick={startTutorial}>使い方</button></header>
      <h1>一杯ずつ、好きな味へ</h1>
      <p>下のタブか、左右のスワイプで画面を切り替えられます。</p>
      <button className="start-record" ref={node => { tutorialTargets.current[0] = node; }}
        onClick={() => { setFromAlbum(false); setQuickDraft({ ...emptyQuickRamen, image: "images/yofukashi-tamago.png" }); setScreen("quickCreate"); }}>
        <img src="images/yofukashi-tamago.png" alt="" />
        <span>見本の写真に名前をつける <b>→</b></span>
      </button>
      <button className="own-photo" onClick={() => { setFromAlbum(false); setQuickDraft(emptyQuickRamen); setScreen("quickCreate"); }}><Icon name="camera" size={20} />自分の写真で記録する</button>
      <div className="explore">
        <button ref={node => { tutorialTargets.current[1] = node; }} onClick={() => setScreen("training")}><img src="images/negi-yoseru.png" alt="" /><span>師匠と修行<small>香りや盛り付けのコツを学ぶ</small></span>›</button>
        <button ref={node => { tutorialTargets.current[2] = node; }} onClick={() => setScreen("supreme")}><img src={currentSupreme?.image || "images/sudachi-ramen.png"} alt="" /><span>私の一杯を改良する<small>学んだ工夫を試し、前の味と比べる</small></span>›</button>
        <button ref={node => { tutorialTargets.current[3] = node; }} onClick={() => setScreen("family")}><Icon name="family" size={28} /><span>みんなに共有<small>好きな一杯にスタンプを押す</small></span>›</button>
      </div>
    </main>
  );

  const TutorialTour = () => {
    const steps = [
      { title: "一杯を記録する", copy: <><strong>写真と名前で一杯を記録</strong><span>名前とメモはアルバムに残ります。選んだ写真は再読み込みで消えます。</span></> },
      { title: "師匠と修行", copy: <span>初級から始め、3回提出すると中級、6回で上級に挑戦できます。ヒントを読んでも減点はありません。</span> },
      { title: "私の一杯", copy: <span>スープや麺を変えて試作し、前のレシピと比べてお気に入りを残せます。</span> },
      { title: "家族の投稿", copy: <span>このブラウザー内で投稿やリアクションを試せます。別の端末には届きません。</span> },
    ];
    const step = steps[tutorialStep];
    const spotlightStyle = { top: tutorialTarget.top, left: tutorialTarget.left, width: tutorialTarget.width, height: tutorialTarget.height } as CSSProperties;
    const panelStyle = { top: tutorialTarget.tooltipTop, left: tutorialTarget.tooltipLeft, width: tutorialTarget.tooltipWidth } as CSSProperties;
    return <div className="tutorial-tour" aria-live="polite">
      <div className="tutorial-interaction-blocker" />
      <div className="tutorial-spotlight" style={spotlightStyle} />
      <section className="tutorial-panel" style={panelStyle} role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
        <small>{tutorialStep + 1} / {steps.length}</small><button className="tour-skip" onClick={finishTutorial}>閉じる</button>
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
    ["condiments", "薬味"],
    ["aromaticOil", "香味油・調味料"],
    ["finish", "仕上げ"],
    ["commitment", "自分なりのこだわり"],
  ];

  const SupremeScreen = (cup = currentSupreme) => {
    if (!cup) {
      return <><Header title="私の一杯" /><main className="content supreme-empty"><div className="page-intro"><small>最初の一杯</small><h1>今のあなたが一番好きなラーメンは、どんな一杯ですか？</h1><p>まずは、いつもの一杯から始めてみましょう。すべての項目を埋めなくても大丈夫です。</p></div><button className="primary-button full-button" onClick={() => { setSupremeForm({ ...emptySupremeCup, id: `supreme-${Date.now()}` }); setScreen("supremeEdit"); }}>最初の私の一杯を登録する</button></main></>;
    }
    const isShared = familyDishes.some((dish) => dish.sourceId === "supreme-current");
    return <>{!inWorkshop && <Header title="私の一杯" />}<main className="supreme-detail">
      {inWorkshop && <div className="recipe-tip">
        <strong>{page === 4 ? "あなたにとって一番の一杯を作ろう" : "私の一杯を登録しました（展示体験）"}</strong>
        <p>{page === 4 ? "たまごラーメンを自分好みに。名前や具材を変えて、元の一杯と比べられます。" : cup.id === starter.id ? "元の一杯を残しました。変えずに残すのも、自分の好みを知る一歩です。" : "試作品を新しい一杯に選びました。次は家族に見せる一杯を選びます。"}</p>
      </div>}
      <div className="supreme-hero">{cup.image && viewPhoto(cup.image, cup.title)}{cup.image ? <img src={cup.image} alt={cup.title} /> : <span className="no-photo">写真なし</span>}<div><small>第{cup.generation}代・現在の一杯</small><h1>{cup.title}</h1><span>{cup.date}</span></div></div>
      <div className="content supreme-paper"><div className="supreme-heading"><span>私</span><div><small>材料を変えて、前のレシピと比べられます</small><strong>今のレシピ</strong></div><span>杯</span></div>
        <dl className="supreme-composition">{supremeRows.map(([field, label]) => <div key={field}><dt>{label}</dt><dd>{cup[field] || "まだ決めていない"}</dd></div>)}</dl>
        {inWorkshop ? <button className="primary-button full-button" onClick={() => page === 4 ? openSupremeEditor(true) : move(8)}>{page === 4 ? "このレシピをもとに試作する" : "第三章　みんなに共有 →"}</button> : <>
        {nextSupremeIdeas.length > 0 && <section className="next-idea-card"><small>次に試したい工夫</small>{nextSupremeIdeas.map((idea) => <strong key={idea}>{idea}</strong>)}</section>}
        {rememberedTips.length > 0 && <p className="remembered-count">修行で覚えている工夫　{rememberedTips.length}件</p>}
        {shareUpdatePrompt && <section className="share-confirm"><strong>家族の看板メニューも更新しますか？</strong><p>私の一杯を更新しても、自動では共有されません。</p><div><button className="primary-button" onClick={shareCurrentSupreme}>看板メニューを更新</button><button className="outline-button" onClick={() => setShareUpdatePrompt(false)}>今は更新しない</button></div></section>}
        <button className="primary-button full-button" onClick={() => openSupremeEditor(true)}>このレシピをもとに試作する</button>
        <div className="supreme-actions"><button onClick={() => openSupremeEditor(false)}>今のレシピを編集</button><button onClick={() => setScreen("supremeHistory")}>過去のレシピを見る</button></div>
        <button className="share-button" onClick={shareCurrentSupreme}>{isShared ? "家族の看板メニューを更新する" : "家族の看板メニューに共有する"}</button>
        </>}
      </div>
    </main></>;
  };

  const SupremeFormFields = () => {
    const options: Partial<Record<keyof SupremeCup, string[]>> = {
      soup: ["塩", "醤油", "味噌", "豚骨", "魚介", "鶏白湯", "その他", "まだ決めていない"],
      noodle: ["極細麺", "細麺", "中太麺", "太麺", "縮れ麺", "その他", "まだ決めていない"],
      chashu: ["豚バラ", "豚肩ロース", "鶏チャーシュー", "なし", "その他"],
      ingredients: ["卵", "メンマ", "ねぎ", "もやし", "コーン", "のり", "焼き鳥", "半熟卵", "焼きのり1枚", "なし"],
      aromaticOil: ["なし", "ごま油をひとたらし", "鶏油", "ラー油", "その他"],
      finish: ["白ごま", "黒こしょう", "すだち", "なし", "その他"],
    };
    return <div className="supreme-form-fields">
      <label className="field-label">ラーメンの名前 <span className="required-mark">必須</span><input value={supremeForm.title} onChange={(event) => setSupremeForm((current) => ({ ...current, title: event.target.value }))} placeholder="商品名や、いつもの呼び方でも大丈夫" /></label>
      {supremeRows.map(([field, label]) => <section className="supreme-input-row" key={field}><label className="field-label">{label} <small>任意</small><input list={`supreme-${field}`} value={String(supremeForm[field])} onChange={(event) => setSupremeForm((current) => ({ ...current, [field]: event.target.value }))} placeholder={field === "commitment" ? "例：最後までさっぱり食べられること" : "自由入力"} /></label>{options[field] && <datalist id={`supreme-${field}`}>{options[field]?.map((item) => <option value={item} key={item} />)}</datalist>}{options[field] && <div className="form-chips compact">{options[field]?.map((item) => <button type="button" aria-pressed={field === "ingredients" ? supremeForm.ingredients.split("・").includes(item) : supremeForm[field] === item} key={item} onClick={() => setSupremeForm((current) => {
        if (field !== "ingredients" || item === "なし") return { ...current, [field]: item };
        const items = new Set(current.ingredients.split("・").filter(value => value && value !== "なし"));
        if (items.has(item)) items.delete(item);
        else items.add(item);
        return { ...current, ingredients: [...items].join("・") };
      })}>{item}</button>)}</div>}</section>)}
    </div>;
  };

  const SupremeEditor = ({ prototype = false }: { prototype?: boolean }) => <>{!inWorkshop && <Header title={prototype ? "新しい一杯を試作" : "私の一杯を編集"} />}<main className="content supreme-editor">
    <div className="page-intro"><small>{prototype ? "現在の内容を引き継いでいます" : "今の好みを、好きな言葉で"}</small><h1>{prototype ? "変更したいところだけ試してみる" : "私の一杯を整える"}</h1><p>{inWorkshop ? "麺や具材を変えて比べましょう。展示の変更は履歴に残りません。" : "ボタンで選ぶか、自由に入力できます。"}</p></div>
    {supremeForm.image ? <div className="supreme-edit-photo">{viewPhoto(supremeForm.image, "登録するラーメン")}<img src={supremeForm.image} alt="登録するラーメン" /><button onClick={() => supremePhotoInput.current?.click()}>写真を変更</button></div> : <button className="supreme-photo-empty" onClick={() => supremePhotoInput.current?.click()}><Icon name="camera" size={32} /><strong>完成写真を選ぶ</strong></button>}
    <input ref={supremePhotoInput} className="hidden-input" type="file" accept="image/*" onChange={chooseSupremeFile} />
    <section className="exhibition-photos"><small>展示会用の写真から選ぶ</small><div>{["images/sudachi-ramen.png", "images/negi-yoseru.png", "images/yofukashi-tamago.png"].map((image, index) => <button className={supremeForm.image === image ? "selected" : ""} key={image} onClick={() => setSupremeForm((current) => ({ ...current, image }))}><img src={image} alt={`展示用ラーメン ${index + 1}`} /></button>)}</div></section>
    {SupremeFormFields()}
    {prototype && <label className="field-label">食べた感想・変更した理由 <small>任意</small><textarea value={supremePrototype?.reflection ?? ""} onChange={(event) => setSupremePrototype((current) => current ? { ...current, reflection: event.target.value } : current)} placeholder="例：ごま油の香りがすだちとよく合い、もっと好きな味になった" /></label>}
    <button className="primary-button full-button" disabled={!supremeForm.title.trim() || !supremeForm.image} onClick={prototype ? saveSupremePrototype : saveSupremeProfile}>{prototype ? "登録して比べる" : "保存する"}</button>
  </main></>;

  const SupremeCompare = (baseCup = currentSupreme) => {
    if (!baseCup || !supremePrototype) return null;
    const changes = supremeRows.filter(([field]) => baseCup[field] !== supremePrototype[field]);
    return <>{!inWorkshop && <Header title="二杯を食べ比べる" />}<main className="content supreme-compare"><div className="page-intro"><small>違いを見ながら、自分の好みで決める</small><h1>今回の一杯は、これまでの一杯よりもあなたの好みに近づきましたか？</h1></div><div className="supreme-compare-photos"><figure className="photo-figure">{baseCup.image && viewPhoto(baseCup.image, baseCup.title)}{baseCup.image ? <img src={baseCup.image} alt={baseCup.title} /> : <span className="no-photo">写真なし</span>}<figcaption><small>現在の私の一杯</small><strong>{baseCup.title}</strong></figcaption></figure><figure className="photo-figure">{supremePrototype.image && viewPhoto(supremePrototype.image, supremePrototype.title)}{supremePrototype.image ? <img src={supremePrototype.image} alt={supremePrototype.title} /> : <span className="no-photo">写真なし</span>}<figcaption><small>今回の試作品</small><strong>{supremePrototype.title}</strong></figcaption></figure></div><section className="change-list"><h2>変更したところ</h2>{changes.length ? changes.map(([field, label]) => <div key={field}><span>{label}</span><p><del>{baseCup[field] || "なし"}</del><b>→</b><strong>{supremePrototype[field] || "なし"}</strong></p></div>) : <p>構成はそのまま。写真や食べた印象を比べて決められます。</p>}</section>{supremePrototype.reflection && <blockquote className="prototype-reflection">「{supremePrototype.reflection}」</blockquote>}<div className="comparison-actions"><button className="primary-button" onClick={promoteSupremePrototype}>{inWorkshop ? "試作品を私の一杯に登録する" : "新しい私の一杯にする"}</button><button className="outline-button" onClick={() => { setSupremeForm(supremePrototype); if (inWorkshop) move(5); else setScreen("supremePrototype"); }}>もう少し改良してみる</button><button className="outline-button" onClick={() => { if (inWorkshop) { setChosenCup(starter); move(7); } else setScreen("supreme"); }}>{inWorkshop ? "元の一杯を登録する" : "今までの私の一杯を残す"}</button></div><p className="fineprint">{inWorkshop ? "選んだ一杯を次の共有体験に使います。通常の履歴には残りません。" : "どの選択でも、今回の試作記録は歴史に残ります。"}</p></main></>;
  };

  const SupremeHistory = () => <><Header title="歴代の私の一杯" /><main className="content supreme-history">
    <div className="page-intro"><small>好みが変わってきた足あと</small><h1>私の一杯の変遷</h1><p>詳しい構成を見比べ、気になった過去の工夫を次の試作へ引き継げます。</p></div>
    <div className="supreme-timeline">{[...supremeCups].sort((a, b) => b.generation - a.generation).map((cup) => {
      const isOpen = historyDetailId === cup.id;
      return <article className={cup.id === currentSupremeId ? "current" : ""} key={cup.id}>
        <div className="generation-mark">第{cup.generation}代</div>{cup.image ? <img src={cup.image} alt={cup.title} /> : <span className="no-photo">写真なし</span>}
        <div><small>{cup.date}{cup.id === currentSupremeId ? " ・ 現在の一杯" : ""}</small><h2>{cup.title}</h2><p>{cup.reason}</p><dl><div><dt>スープ</dt><dd>{cup.soup || "未定"}</dd></div><div><dt>香味油</dt><dd>{cup.aromaticOil || "なし"}</dd></div></dl><button className="history-detail-toggle" onClick={() => setHistoryDetailId(isOpen ? "" : cup.id)}>{isOpen ? "詳しい構成を閉じる" : "詳しい構成を見る"}</button>{cup.id !== currentSupremeId && <button className="history-restore" onClick={() => { setCurrentSupremeId(cup.id); setShareUpdatePrompt(familyDishes.some((dish) => dish.sourceId === "supreme-current")); setScreen("supreme"); }}>この一杯に戻す</button>}</div>
        {isOpen && <section className="history-composition"><dl>{supremeRows.map(([field, label]) => <div key={field}><dt>{label}</dt><dd>{cup[field] || "まだ決めていない"}</dd></div>)}</dl><button onClick={() => { const id = `prototype-${Date.now()}`; setSupremeForm({ ...cup, id }); setSupremePrototype({ ...cup, id, baseId: currentSupreme?.id ?? cup.id, reflection: `第${cup.generation}代「${cup.title}」の構成を参考に試作` }); setScreen("supremePrototype"); window.scrollTo({ top: 0 }); }}>この内容を参考に試作する</button></section>}
      </article>;
    })}</div>
    {supremeTrials.length > 0 && <section className="trial-history"><h2>これまでの試作記録</h2>{supremeTrials.map((trial) => <div key={trial.id}>{trial.image ? <img src={trial.image} alt={trial.title} /> : <span className="no-photo">写真なし</span>}<span><strong>{trial.title}</strong><small>{trial.reflection || "試したことを記録しました"}</small></span></div>)}</section>}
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

  const QuickCreate = () => <><Header title={quickDraft.id ? "一杯の記録を編集" : "一杯を記録する"} /><main className="content quick-create"><div className="page-intro"><small>写真と名前だけで完成</small><h1>{quickDraft.id ? "記録を編集する" : "一杯に名前をつけよう"}</h1><p>選んだ写真は再読み込みで消えます。名前とメモは残ります。</p></div>{quickDraft.image ? <div className="quick-photo"><img src={quickDraft.image} alt="登録するラーメン" /><button onClick={() => setQuickDraft((current) => ({ ...current, image: "" }))}>写真を外す</button></div> : <div className="quick-photo-empty"><Icon name="camera" size={36} /><strong>ラーメンの写真</strong><span>{quickDraft.id ? "写真の再選択は任意です" : "新規登録には写真が必要です"}</span></div>}<input ref={quickCameraInput} className="hidden-input" type="file" accept="image/*" capture="environment" onChange={chooseQuickFile} /><input ref={quickAlbumInput} className="hidden-input" type="file" accept="image/*" onChange={chooseQuickFile} /><div className="quick-photo-actions"><button className="primary-button" onClick={() => quickCameraInput.current?.click()}>写真を撮る</button><button className="outline-button" onClick={() => quickAlbumInput.current?.click()}>アルバムから選ぶ</button></div><button className="sample-button" onClick={() => setQuickDraft((current) => ({ ...current, image: "images/yofukashi-tamago.png" }))}><Icon name="sparkle" size={17} />展示用の写真で試す</button><label className="field-label">ラーメンの名前 <span className="required-mark">必須</span><input value={quickDraft.title} onChange={(event) => setQuickDraft((current) => ({ ...current, title: event.target.value }))} placeholder="例：夜更かしたまごラーメン" /></label><label className="field-label">説明・メモ <small>任意</small><textarea value={quickDraft.note} onChange={(event) => setQuickDraft((current) => ({ ...current, note: event.target.value }))} placeholder="作ったときのことを、ひとこと" /></label><p className="auto-date">作成日は保存時に自動で記録されます。</p><button className="primary-button full-button" disabled={(!quickDraft.id && !quickDraft.image) || !quickDraft.title.trim()} onClick={saveQuickRamen}>{quickDraft.id ? "変更を保存する" : "自分のアルバムに保存する"}</button></main></>;

  const [savedQuickId, setSavedQuickId] = useState("");
  const savedQuick = quickRamens.find(item => item.id === savedQuickId);
  useEffect(() => {
    if (screen !== "quickAlbum" && screen !== "quickCreate") setSavedQuickId("");
  }, [screen]);

  const QuickAlbum = () => <><Header title="ラーメンアルバム" /><main className="content quick-album">
    {savedQuick && <section className="record-next" aria-label="記録完了">
      <strong role="status">「{savedQuick.title}」を記録しました</strong>
      {savedQuick.shared ? <span role="status">共有済み（この端末のみ）</span> :
        <button className="primary-button" onClick={() => upsertQuickShare(savedQuick)}>みんなに共有（この端末のみ）</button>}
    </section>}<button className="primary-button full-button" onClick={() => { setFromAlbum(true); setQuickDraft(emptyQuickRamen); setScreen("quickCreate"); }}><Icon name="camera" />一杯を記録</button>{quickRamens.length ? <div className="quick-album-grid">{quickRamens.map((item) => <button key={item.id} onClick={() => { setFromAlbum(true); setQuickDraft(item); setScreen("quickCreate"); }}>{item.image ? <img src={item.image} alt={item.title} /> : <span className="no-photo">写真なし</span>}<div><small>{item.date}{item.shared ? " ・ 家族に共有済み" : ""}</small><strong>{item.title}</strong>{item.note && <p>{item.note}</p>}<span>見る・編集 ›</span></div></button>)}</div> : <div className="empty-note"><Icon name="bowl" size={34} /><strong>まだ一杯もありません</strong><p>写真と名前だけで、最初の一杯を残せます。</p></div>}</main></>;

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
    return <>{!inLesson && <Header title="師匠との修行" />}<main className="content training-home"><section className="training-rank-card"><div><button className="rank-help" onClick={() => helpRef.current?.showModal()}>ランクの仕組み ›</button><small>現在の修行ランク</small><strong>{ranks[rankIndex]}</strong><span>{trainingAttempts.length}杯を再現しました</span></div><div className="rank-seal">{rankIndex + 1}</div><div className="rank-progress"><div><i style={{ width: `${rankProgress}%` }} /></div><span>{rankIndex >= 4 ? "達人として腕を磨いています" : `次の「${ranks[rankIndex + 1]}」まであと${nextRankAt - trainingAttempts.length}回`}</span></div></section><div className="page-intro"><small>見本をよく見て、自分の手で</small><h1>どの一杯を再現する？</h1><p>ヒントを見ても減点はありません。写真から作りたい一杯を選びましょう。</p></div><p className="scoring-note">点数は入力内容から算出する参考値で、写真や調理内容は分析しません。展示用のサンプル点数も含まれます。</p>{(["初級", "中級", "上級"] as Difficulty[]).map((difficulty) => <section className="training-level" key={difficulty}><div className="training-level-heading"><div><span>{difficulty}</span><strong>{difficulty === "初級" ? "手軽なアレンジ" : difficulty === "中級" ? "組み合わせを学ぶ" : "仕込みと盛り付け"}</strong></div>{!isUnlocked(difficulty) && <small>{difficulty === "中級" ? "見習い" : "一人前"}で解放</small>}</div><div className={!isUnlocked(difficulty) ? "challenge-grid locked" : "challenge-grid"}>{trainingChallenges.filter((item) => item.difficulty === difficulty).map((challenge) => { const attempts = trainingAttempts.filter((item) => item.challengeId === challenge.id); const best = attempts.length ? Math.max(...attempts.map((item) => item.score)) : null; return <button key={challenge.id} aria-haspopup={!isUnlocked(difficulty) ? "dialog" : undefined} onClick={() => {
          if (isUnlocked(difficulty)) return startTraining(challenge);
          setRequiredRank(difficulty === "中級" ? 1 : 2);
          rankRef.current?.showModal();
        }}><div className="challenge-image"><img src={challenge.image} alt={`${challenge.title}の完成見本`} />{!isUnlocked(difficulty) && <span>ランクを上げて挑戦</span>}{best && <b>最高参考点 {best}点</b>}</div><div className="challenge-copy"><small>{masters[challenge.master].name} ・ {challenge.difficulty}</small><h2>{challenge.title}</h2><p>{challenge.ingredients.join("・")}</p></div></button>; })}</div></section>)}{!inLesson && <button className="outline-button" onClick={() => setScreen("trainingRecords")}>これまでの修行記録を見る</button>}</main></>;
  };

  const TrainingDetail = () => <>{!inLesson && <Header title="修行のお題" />}<main className="training-detail"><div className="training-hero">{viewPhoto(selectedTraining.image, selectedTraining.title)}<img src={selectedTraining.image} alt={`${selectedTraining.title}の完成見本`} /><span>完成見本</span><div><small>{selectedTraining.difficulty} ・ {masters[selectedTraining.master].name}</small><h1>{selectedTraining.title}</h1></div></div><div className="content training-detail-body"><section className="master-speech"><MasterPortrait id={selectedTraining.master} small /><div><small>{masters[selectedTraining.master].specialty}</small><p>「{selectedTraining.message}」</p></div></section><section className="training-focus"><small>見本で注目するところ</small><strong>{selectedTraining.focus}</strong><div>{selectedTraining.ingredients.map((item) => <span key={item}>{item}</span>)}</div></section>{trainingDraft.hintCount > 0 && <section className="hint-stack"><h2>師匠からのヒント</h2>{selectedTraining.hints.slice(0, trainingDraft.hintCount).map((hint, index) => <div key={hint}><span>{index + 1}</span><p>{hint}</p></div>)}<small>ヒントを聞いても減点はありません。</small></section>}<button className="outline-button hint-button" disabled={trainingDraft.hintCount >= selectedTraining.hints.length} onClick={() => setTrainingDraft((current) => ({ ...current, hintCount: Math.min(selectedTraining.hints.length, current.hintCount + 1) }))}><Icon name="sparkle" />{trainingDraft.hintCount ? "もう一つヒントを聞く" : "師匠にヒントを聞く"}</button><button className="primary-button full-button" onClick={() => inLesson ? move(2) : setScreen("trainingSubmit")}>{inLesson ? "用意された一杯で提出に進む →" : "この一杯を作ってみる"}</button></div></main></>;

  const trainingPhotoOptions = () => <>
        <button className="primary-button photo-main" onClick={() => trainingCameraInput.current?.click()}>
          <Icon name="camera" />
          <span><strong>作った一杯を撮る</strong><small>写真は記録用です。採点には使いません</small></span>
        </button>
        <button className="outline-button" onClick={() => trainingAlbumInput.current?.click()}>アルバムから選ぶ</button>
        <section className="exhibition-photos">
          <small>展示会用の写真から選ぶ</small>
          <div>{["images/sudachi-ramen.png", "images/negi-yoseru.png", "images/yakitori-ramen.jpg"].map((image, index) => <button className={trainingDraft.photo === image ? "selected" : ""} key={image} onClick={() => setTrainingDraft((current) => ({ ...current, photo: image }))}><img src={image} alt={`展示用の提出写真 ${index + 1}`} /></button>)}</div>
        </section>
  </>;

  const TrainingSubmit = () => (
    <>
      {!inLesson && <Header title="修行の内容を記録" />}
      <main className="content training-submit">
        <div className="page-intro">
          <small>見本と自分の一杯を見比べる</small>
          <h1>{inLesson ? "写真と食材を確認しましょう" : "できた一杯と取り組みを記録"}</h1>
          <p>写真は記録用です。食材名と工夫の入力から、簡易な参考点を計算します。</p>
        </div>
        <div className="submission-compare">
          <figure className="photo-figure">{viewPhoto(selectedTraining.image, "師匠の完成見本")}<img src={selectedTraining.image} alt="師匠の完成見本" /><figcaption>師匠の見本</figcaption></figure>
          <figure className={!trainingDraft.photo ? "empty" : ""}>
            {trainingDraft.photo ? <img src={trainingDraft.photo} alt="自分が作ったラーメン" /> : <Icon name="camera" size={30} />}
            <figcaption>{inLesson ? "提出する一杯" : "自分の一杯"}</figcaption>
          </figure>
        </div>
        <input ref={trainingCameraInput} className="hidden-input" type="file" accept="image/*" capture="environment" onChange={chooseTrainingFile} />
        <input ref={trainingAlbumInput} className="hidden-input" type="file" accept="image/*" onChange={chooseTrainingFile} />
        {inLesson && <details className="demo-photo-options"><summary>写真を変更する（任意）</summary>{trainingPhotoOptions()}</details>}
        {!inLesson && trainingPhotoOptions()}
        <label className="field-label">使用した食材<input value={trainingDraft.ingredients} onChange={(event) => setTrainingDraft((current) => ({ ...current, ingredients: event.target.value }))} placeholder="例：塩ラーメン、すだち、ねぎ" /></label>
        <label className="field-label">工夫したこと <small>任意</small><textarea value={trainingDraft.effort} onChange={(event) => setTrainingDraft((current) => ({ ...current, effort: event.target.value }))} placeholder={selectedTraining.hints[0]} /></label>
        {inLesson && <button className="hint-fill" onClick={() => setDemoDraft(current => ({ ...current, effort: current.effort ? current.effort + "、" + selectedTraining.focus : selectedTraining.focus }))} disabled={trainingDraft.effort.includes(selectedTraining.focus)}>{trainingDraft.effort.includes(selectedTraining.focus) ? "✓ 見本の工夫を入力しました" : "＋ 見本の工夫を入力する"}</button>}
        <label className="field-label">{inLesson ? "感想・次に試したいこと" : "食べてみた感想"} <small>任意</small><textarea value={trainingDraft.impression} onChange={(event) => setTrainingDraft((current) => ({ ...current, impression: event.target.value }))} placeholder={inLesson ? "例：週末に家でも作ってみたい" : "味や香りは、自分が感じた言葉でどうぞ"} /></label>
        <details className="score-help" open={!inLesson}><summary>参考点の計算方法</summary><p className="scoring-note">参考点は78点を基準に、お題の食材名と入力欄の文字一致数×3点、工夫欄の記入があれば2点を加算します。計算式上の上限は94点ですが、現在のお題は食材3項目のため最高89点です。写真・盛り付け・調理の出来・味・香り・感想の内容・工夫の具体性は評価せず、師匠やAIが写真を確認することもありません。</p></details>
        <button className="primary-button full-button" disabled={!trainingDraft.photo || !trainingDraft.ingredients.trim()} onClick={submitTraining}>{inLesson ? "この内容で提出して参考点を見る" : "参考点を表示する"}</button>
      </main>
    </>
  );

  const TrainingResult = () => {
    if (!latestTrainingAttempt) return null;
    const rankedUp = trainingAttempts.length % 3 === 0;
    return (
      <>
        {!inLesson && <Header title="修行の参考点" />}
        <main className="content training-result">
          {rankedUp && <section className="rank-up-banner"><span>昇</span><div><small>修行を続けた成果です</small><strong>「{ranks[rankIndex]}」に昇格！</strong><p>{rankIndex === 1 ? "中級のお題が解放されました。" : "新しいお題に挑戦できます。"}</p></div></section>}
          <div className="result-photos">
            <figure className="photo-figure">{viewPhoto(selectedTraining.image, "完成見本")}<img src={selectedTraining.image} alt="完成見本" /><figcaption>見本</figcaption></figure>
            <figure className="photo-figure">{viewPhoto(latestTrainingAttempt.image, "提出したラーメン")}<img src={latestTrainingAttempt.image} alt="提出したラーメン" /><figcaption>今回の一杯</figcaption></figure>
          </div>
          <section className="result-score">
            <small>入力内容から算出した参考点</small>
            <strong>{latestTrainingAttempt.score}<span>点</span></strong>
            <p>写真・盛り付け・調理の出来・味・香りを評価した点数ではありません。</p>
            <div className="result-master"><span>ルールによる模擬採点</span></div>
          </section>
          {!inLesson && <p className="scoring-note">計算方法：78点＋（お題の食材名と入力欄の文字一致数×3点）＋（工夫欄の記入ありで2点）。現在のお題は食材3項目のため最高89点です。写真・調理の出来・味・香り・感想の内容・工夫の具体性は評価しません。</p>}
          <div className="result-points">
            <div><span>この課題のポイント</span><strong>{latestTrainingAttempt.good}</strong></div>
            <div><span>次に試せるヒント</span><strong>{latestTrainingAttempt.next}</strong></div>
          </div>
          {inLesson ? <div className="lesson-finish">
            <div className="recipe-tip"><strong>今回の内訳</strong><p>基本 78点 ＋ 食材名の一致（各3点）{selectedTraining.ingredients.filter(item => latestTrainingAttempt.ingredients.includes(item)).length * 3}点 ＋ 工夫の記入 {latestTrainingAttempt.effort.trim() ? 2 : 0}点</p></div>
            <p className="lesson-wrap">今回の修行はここまでです。別のお題でも経験を積むと、自分の好きな味や試したい工夫が見えてきます。</p>
            <button className="primary-button full-button" onClick={() => move(4)}>第二章　私の一杯へ →</button>
            <button className="museum-end" onClick={() => move(2)}>入力を変えてもう一度試す</button>
          </div> : <>
          <section className="training-learning"><small>今回覚えた工夫</small><h2>{trainingLearning.tip}</h2><div className="learning-compare"><div><span>現在の私の一杯</span><strong>{trainingLearning.label}：{trainingLearning.current}</strong></div><b>→</b><div><span>今回の修行</span><strong>{trainingLearning.label}：{trainingLearning.trial}</strong></div></div><blockquote>「{trainingLearning.message}」<small>{masters[selectedTraining.master].name}</small></blockquote><p>修行ランクとは別に、取り入れるかどうかは自分の好みで決められます。</p><div className="learning-actions"><button className="primary-button" onClick={() => saveTrainingIdea(true)}>「私の一杯」に工夫をメモする</button><button className="outline-button" onClick={() => saveTrainingIdea(false)}>工夫だけ覚えておく</button><button className="outline-button" onClick={() => setScreen("supreme")}>今の一杯のままでいい</button></div></section>
          <section className="result-progress"><div><span>現在の修行ランク</span><strong>{ranks[rankIndex]}</strong></div><div className="rank-progress"><div><i style={{ width: `${rankProgress}%` }} /></div><span>{rankIndex >= 4 ? "達人として挑戦中" : `次のランクまであと${nextRankAt - trainingAttempts.length}回`}</span></div></section>
          <div className="result-actions"><button className="primary-button" onClick={() => startTraining(selectedTraining)}>もう一度挑戦する</button><button className="outline-button" onClick={() => setScreen("training")}>別の修行に挑戦する</button>{latestTrainingAttempt.shared ? <p>家族の投稿に共有済みです</p> : <button className="share-button" onClick={shareTraining}>家族の投稿に新メニューとして共有する</button>}</div>
          </>}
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
      {latestSolo && <section className="welcome-back">{latestSolo.image ? <img src={latestSolo.image} alt={latestSolo.title} /> : <span className="no-photo">写真なし</span>}<div><small>{masters[latestSolo.master].name}が覚えています</small><strong>この前の「{latestSolo.title}」</strong><p>{latestSolo.master === "hana" ? `この前は${latestSolo.choice.includes("寄せ") ? "寄せて" : "散らして"}盛ったね。今日は同じねぎを、${latestSolo.choice.includes("寄せ") ? "散らして" : "寄せて"}みる？` : "この前の気づきから、もう一歩試してみる？"}</p></div></section>}
      <div className="counter-scene"><div className="counter-title"><small>三人とも、カップラーメン大歓迎</small><h1>小さな食堂の師匠たち</h1></div><div className="master-row"><MasterCard id="hana" /><MasterCard id="gen" /><MasterCard id="maki" /></div><div className="counter-board" /></div>
      {latestSolo?.master === "hana" && draft.master === "hana" && <div className="return-actions"><button className="primary-button" onClick={() => startChoice("hana", opposite)}>試してみる</button><button className="outline-button" onClick={() => setDraft((d) => ({ ...d, master: "gen" }))}>今日は別の師匠へ</button></div>}
      <section className="master-focus"><div className="master-talk"><MasterPortrait id={draft.master} small /><p>「{currentMaster.line}」</p></div>
        {draft.master === "hana" && <><h2>今日のお昼なら、どっちの盛り方が好き？</h2><div className="sample-pair"><button onClick={() => setDraft((d) => ({ ...d, choice: "今日は、ねぎを全体に散らしてみる" }))} className={draft.choice.includes("散ら") ? "selected" : ""}><img src="images/negi-chirasu.png" alt="ねぎを全体に散らした塩ラーメン" /><strong>全体に散らす</strong></button><button onClick={() => setDraft((d) => ({ ...d, choice: "今日は、ねぎを片側に寄せてみる" }))} className={draft.choice.includes("寄せ") ? "selected" : ""}><img src="images/negi-yoseru.png" alt="ねぎを片側に寄せた塩ラーメン" /><strong>片側に寄せる</strong></button></div><button className="primary-button full-button" disabled={!draft.choice} onClick={() => startChoice("hana", draft.choice)}>今日はこっちで作る</button></>}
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
    return <><Header title="師匠の講評" /><main className="detail-content"><section className="review-hero">{selectedSolo.image ? <img src={selectedSolo.image} alt={selectedSolo.title} /> : <span className="no-photo">写真なし</span>}<div className={`master-stamp ${selectedSolo.master}`}><span>{masters[selectedSolo.master].name.replace("師匠", "")}</span><strong>お墨付き</strong></div></section><div className="detail-body">
      <small className="maker">{selectedSolo.goal ? `目標　${selectedSolo.goal}` : "今日試したこと"}</small><h1 className="tried-line">{selectedSolo.choice}</h1><h2 className="dish-title">{selectedSolo.title}</h2><Meta flavor={selectedSolo.flavor} category={selectedSolo.category} />{selectedSolo.score && <p className="solo-score">自己採点 <strong>{selectedSolo.score}点</strong></p>}{(selectedSolo.materials || selectedSolo.method || selectedSolo.impression || selectedSolo.improvement) && <section className="saved-trial-details">{selectedSolo.materials && <div><small>材料</small><p>{selectedSolo.materials}</p></div>}{selectedSolo.amounts && <div><small>分量</small><p>{selectedSolo.amounts}</p></div>}{selectedSolo.method && <div><small>作り方</small><p>{selectedSolo.method}</p></div>}{selectedSolo.impression && <div><small>感想</small><p>{selectedSolo.impression}</p></div>}{selectedSolo.improvement && <div><small>次回の改善点</small><p>{selectedSolo.improvement}</p></div>}</section>}
      <section className="master-review open-review"><div className="master-heading"><MasterPortrait id={selectedSolo.master} small /><div><small>{masters[selectedSolo.master].specialty}</small><strong>{masters[selectedSolo.master].name}</strong></div><div className="score"><strong>花丸</strong></div></div><blockquote>「{selectedSolo.review}」</blockquote><div className="review-point"><small>今回、認めた工夫</small><strong>{selectedSolo.freeform ? "自分の方法で作り、写真と名前を残したこと" : selectedSolo.master === "hana" ? "ねぎの置き方を自分で選んだこと" : selectedSolo.master === "gen" ? `${selectedSolo.reflection}という自分の気づき` : `${selectedSolo.choice.replace("を使ってみる", "")}をまた使える工夫にしたこと`}</strong></div></section>
      <div className="certified-note"><span className="master-seal">認</span><div><strong>{masters[selectedSolo.master].name}のお墨付き</strong><small>写真の余白に一度だけ押し、一杯帳に残しました</small></div></div>
      {sameMaster.length >= 2 && <button className="primary-button full-button" onClick={() => setScreen("compare")}>前回の一杯と見比べる</button>}
      <button className="outline-button" onClick={() => setScreen("records")}>自分の一杯帳を開く</button>
      <button className="outline-button" onClick={() => { setDraft(normalizeDraft({ id: selectedSolo.id, title: selectedSolo.title, photo: selectedSolo.image, flavor: selectedSolo.flavor, category: selectedSolo.category, note: selectedSolo.note, master: selectedSolo.master, choice: selectedSolo.choice, reflection: selectedSolo.reflection ?? "", goal: selectedSolo.goal ?? "", targetSoup: selectedSolo.soup ?? selectedSolo.flavor, soup: selectedSolo.soup ?? selectedSolo.flavor, noodle: selectedSolo.noodle ?? "", toppings: selectedSolo.toppings ?? [], score: selectedSolo.score, materials: selectedSolo.materials ?? "", amounts: selectedSolo.amounts ?? "", method: selectedSolo.method ?? "", impression: selectedSolo.impression ?? "", improvement: selectedSolo.improvement ?? "", freeform: selectedSolo.freeform })); setScreen("register"); }}>この試作記録を編集する</button>
      {selectedSolo.shared ? <p className="shared-state">家族の投稿に共有済み</p> : <button className="share-button" onClick={() => shareSolo(selectedSolo)}>この試作を家族に共有する</button>}
      <button className="text-switch detail-switch" onClick={() => setScreen("masters")}>師匠のところへ戻る</button>
    </div></main></>;
  };

  const CompareScreen = () => {
    if (!selectedSolo) return null;
    const pair = soloRecords.filter((record) => record.master === selectedSolo.master).slice(0, 2);
    return <><Header title="二杯を見比べる" /><main className="content compare-screen"><div className="page-intro"><small>工夫したから、違いが見える</small><h1>どちらをまた作りたい？</h1><p>選んだ一杯を「自分の定番」として残します。</p></div><div className="compare-pair">{pair.map((record) => <button className={record.standard ? "selected" : ""} key={record.id} onClick={() => setSoloRecords((current) => current.map((item) => ({ ...item, standard: item.id === record.id })))}><div>{record.image ? <img src={record.image} alt={record.title} /> : <span className="no-photo">写真なし</span>}{record.standard && <span>自分の定番</span>}</div><strong>{record.title}</strong><small>{record.choice}</small></button>)}</div><button className="primary-button full-button" disabled={!soloRecords.some((record) => record.standard)} onClick={() => setScreen("records")}>この一杯を定番に決める</button></main></>;
  };

  const RecordsScreen = () => <><Header title="自分の一杯帳" /><main className="content menu-content"><div className="page-intro"><small>師匠と試した、小さな工夫</small><h1>わたしの一杯</h1><p>名前も写真も、作った日のまま残っています。</p></div><div className="record-list">{soloRecords.map((record) => <button className="record-card" key={record.id} onClick={() => { setSelectedId(record.id); setScreen("review"); }}><div className="record-image"><img src={record.image} alt="" /><span className="mini-seal">{masters[record.master].name.charAt(0)}</span></div><div><small>{record.date} ・ {masters[record.master].name}</small><strong>{record.title}</strong><Meta flavor={record.flavor} category={record.category} />{record.standard && <b>自分の定番</b>}</div><span className="arrow">›</span></button>)}</div></main></>;

  const FamilyHome = () => <>{!chapter && <Header title="みんなに共有" family action={<button className="family-header-action" onClick={() => setScreen("group")}><Icon name="user" size={18} />設定</button>} />}<main className="content family-community-home">
    {chapter ? <div className="recipe-tip"><strong>{posted.length ? posted.length + "杯を共有しました（展示）" : "自分の投稿はありません"}</strong><p>{personName(example.maker)}さんにスタンプを送ろう。</p></div> : <div className="guide-line"><span>投稿にスタンプを返そう</span>{helpButton}</div>}
    {!chapter && <>
    <section className="family-group-summary"><div className="family-group-icon"><Icon name="family" size={26} /></div><div><small>体験用・このブラウザー内のみ</small><strong>{group.joined ? group.name : "グループに参加していません"}</strong><span>参加メンバー　智子・健太</span></div></section>
    <div className="family-feed-heading"><div><small>新着順</small><h1>みんなの一杯</h1></div><p>{personName(person)}として見ています</p></div>
    </>}
    {chapter && <div className="family-feed-heading"><h1>みんなの一杯</h1><p>あなた：{personName(person)}</p></div>}
    <div className="family-feed">{(chapter ? exhibitPosts : familyDishes).map((dish) => { const mine = dish.maker === person; const reactions = Object.entries(dish.reactions ?? {}).filter(([, people]) => people.length); return <button className="family-feed-card" data-mine={mine} key={dish.id} onClick={() => {
      if (chapter) {
        if (!mine) move(10);
        else if (window.confirm('「' + dish.title + '」の展示投稿を削除しますか？')) {
          setShared(items => items.filter(id => "exhibit-" + id !== dish.id));
        }
        return;
      }
      setSelectedId(dish.id); setScreen("familyDetail");
    }}>{dish.image ? <img src={dish.image} alt={dish.title} /> : <span className="no-photo">写真なし</span>}<div className="family-feed-copy"><div className="family-post-meta"><span>{mine ? "あなたの投稿" : personName(dish.maker) + "さんの投稿"}</span><time>{dish.registeredAt || dish.date}</time>{dish.kind === "signature" && <b>お気に入り</b>}</div><h2>{dish.title}</h2>{dish.note && <p>「{dish.note}」</p>}<div className="family-feed-reactions"><span className="family-feed-reaction-summary">{reactions.length ? reactions.map(([label, people]) => <i key={label}>{label} {people.length}</i>) : mine ? "あなたの一杯" : "感想を伝えよう"}</span><b>{mine ? (chapter ? "投稿を削除" : "詳細を見る ›") : "スタンプを押す ›"}</b></div></div></button>; })}</div>
  </main></>;

  const deletePost = (dish: FamilyDish) => {
    if (chapter || dish.maker !== person || !window.confirm('「' + dish.title + '」の投稿を削除しますか？ 元の記録は残ります。')) return;
    setFamilyDishes(current => current.filter(item => item.id !== dish.id));
    const source = dish.sourceId;
    if (source?.startsWith("quick:")) {
      setQuickRamens(current => current.map(item => source === `quick:${item.id}` ? { ...item, shared: false } : item));
    } else if (source?.startsWith("training:")) {
      setTrainingAttempts(current => current.map(item => source === `training:${item.id}` ? { ...item, shared: false } : item));
    } else if (source && source !== "supreme-current") {
      setSoloRecords(current => current.map(item => source === item.id ? { ...item, shared: false } : item));
    }
    setSelectedId("");
    setScreen("family");
  };
  const FamilyDetail = (selectedFamily = familyDishes.find(dish => dish.id === selectedId)) => selectedFamily ? <>{!chapter && <Header title="投稿の詳細" family />}<main className="family-detail-simple"><div className="family-detail-photo">{selectedFamily.image && viewPhoto(selectedFamily.image, selectedFamily.title)}{selectedFamily.image ? <img src={selectedFamily.image} alt={selectedFamily.title} /> : <span className="no-photo">写真なし</span>}</div><div className="content family-detail-body"><div className="family-detail-author"><div className="family-avatar">{personName(selectedFamily.maker).charAt(0)}</div><div><strong>{personName(selectedFamily.maker)}</strong><span>{selectedFamily.registeredAt || selectedFamily.date}{selectedFamily.location ? ` ・ ${selectedFamily.location}` : ""}</span></div>{selectedFamily.kind === "signature" && <b>お気に入り</b>}</div><h1>{selectedFamily.title}</h1>{selectedFamily.maker !== person ? StampTray(selectedFamily) : !chapter && <button className="outline-button delete-post" onClick={() => deletePost(selectedFamily)}>投稿を削除</button>}
      {chapter ? <>
        <button className="primary-button full-button" disabled={!marks.length} onClick={() => move(11)}>まとめへ進む →</button>
        <button className="outline-button family-back-button" onClick={() => move(9)}>みんなの投稿に戻る</button>
      </> : <><Meta flavor={selectedFamily.flavor} category={selectedFamily.category} />{selectedFamily.score && <><p className="solo-score">{selectedFamily.sourceId?.startsWith("training:") ? "修行の参考点" : "自己評価"} <strong>{selectedFamily.score}点</strong></p>{selectedFamily.sourceId?.startsWith("training:") && <p className="scoring-note">入力内容から算出した参考値です。写真・調理の出来・味・香りは評価していません。</p>}</>}{selectedFamily.note && <p className="family-detail-note">「{selectedFamily.note}」</p>}{selectedFamily.supreme && <section className="family-supreme-composition"><small>{personName(selectedFamily.maker)}の一杯の構成</small><dl>{supremeRows.slice(0, 7).map(([field, label]) => <div key={field}><dt>{label}</dt><dd>{selectedFamily.supreme?.[field] || "未定"}</dd></div>)}</dl><button onClick={() => { const idea = `${personName(selectedFamily.maker)}の一杯から：${selectedFamily.supreme?.aromaticOil || selectedFamily.supreme?.commitment}`; setNextSupremeIdeas((current) => current.includes(idea) ? current : [idea, ...current]); }}>気になった工夫を、自分の候補に保存する</button></section>}<button className="family-favorite-button" onClick={() => toggleSignature(selectedFamily.id)}>{selectedFamily.kind === "signature" ? "お気に入りから外す" : "家族のお気に入りに登録する"}</button><button className="outline-button family-back-button" onClick={() => setScreen("family")}>一覧に戻る</button></>}</div></main></> : null;

  const GroupScreen = () => <><Header title="グループ設定" family /><main className="content family-settings"><div className="page-intro"><small>家族とつながる</small><h1>グループ設定</h1><p>体験用です。コードは照合されず、投稿はグループ間で共通です。</p></div>{group.joined && <section className="settings-card active-group-card"><div className="settings-card-heading"><Icon name="family" size={26} /><div><small>現在のグループ</small><h2>{group.name}</h2><p>参加メンバー　智子・健太</p></div></div><div className="invite-code-row"><div><small>招待コード</small><code>{group.code}</code></div><button onClick={() => { navigator.clipboard?.writeText(group.code); setInviteCopied(true); }}>{inviteCopied ? "コピーしました" : "コードをコピー"}</button></div></section>}<section className="settings-card demo-person-card"><div><small>展示用の利用者切り替え</small><h2>現在：{personName(person)}</h2><p>家族それぞれの見え方とリアクションを確認できます。</p></div><button onClick={() => { setPerson(person === "tomoko" ? "kenta" : "tomoko"); setInviteCopied(false); }}><Icon name="user" size={19} />{person === "tomoko" ? "健太に切り替える" : "智子に切り替える"}</button></section><section className="settings-card"><h2>新しいグループを作る</h2><p>家族にわかりやすい名前を入力してください。</p><label className="field-label">グループ名<input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="例：山岡家の麺仲間" /></label><button className="primary-button full-button" disabled={!groupName.trim()} onClick={() => { setGroup({ name: groupName.trim(), code: `MENKA-${String(Date.now()).slice(-4)}`, joined: true }); setGroupName(""); setInviteCopied(false); }}>この名前で作成する</button></section><section className="settings-card"><h2>招待コードで参加する</h2><p>家族から届いたコードを入力してください。</p><label className="field-label">招待コード<input value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} placeholder="MENKA-0000" /></label><button className="outline-button" disabled={!inviteCode.trim()} onClick={() => { setGroup({ name: "招待された家族の麺仲間", code: inviteCode.trim(), joined: true }); setInviteCode(""); setInviteCopied(false); }}>このグループに参加する</button></section></main></>;

  const SharePrompt = () => {
    if (!pendingShare) return null;

    const record = soloRecords.find(item => item.id === pendingShare.id);
    const share = () => {
      if (record) shareSolo(record);
      setPendingShare(null);
    };
    return <div className="share-prompt-backdrop" role="presentation"><section className="share-prompt" role="dialog" aria-modal="true" aria-labelledby="share-prompt-title"><div className="share-prompt-mark"><Icon name="family" size={28} /></div><small>{record?.title || "登録した一杯"}</small><h2 id="share-prompt-title">この一杯を家族にも見てもらいますか？</h2><p>今回の試作を家族の投稿に共有できます。自分だけの記録として残すこともできます。</p><button className="primary-button" onClick={share}>家族に共有する</button><button className="outline-button" onClick={() => setPendingShare(null)}>自分だけの記録にする</button><span>投稿はこのブラウザー内のみ。別の端末には届きません。</span></section></div>;
  };

  const [opening, setOpening] = useState(false);
  // 背景タブなどでアニメーション終了イベントが届かなくても操作を戻す。
  useEffect(() => {
    if (!opening) return;
    const timer = window.setTimeout(() => { setCue(false); setOpening(false); }, 750);
    return () => window.clearTimeout(timer);
  }, [opening]);
  const curtain = cue && chapter && (
    <button type="button" className={opening ? "chapter-cue opening" : "chapter-cue"} autoFocus onClick={() => {
      if (opening) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setCue(false); return; }
      setOpening(true);
    }} onAnimationEnd={event => {
      if (event.animationName === "open-noren") { setCue(false); setOpening(false); }
    }}>
      <ChapterIcon stage={chapter} />
      <small>{chapters[chapter].number}</small>
      <strong>{chapters[chapter].title}</strong>
      <span className="cue-story">{chapters[chapter].prompt.map(line => <span key={line}>{line}</span>)}</span>
      <span className="cue-next">{chapters[chapter].action}　→</span>
    </button>
  );

  return <div className="app-shell">{curtain}
    <dialog className="dish-preview" ref={previewRef} aria-label="ラーメンの写真" onClose={() => setPreview(null)} onClick={e => e.currentTarget.close()}>
      {preview && <img src={preview.src} alt={preview.title} />}
      <button type="button">閉じる ×</button>
    </dialog>
    <dialog className="rank-notice" ref={rankRef} aria-labelledby="rank-title" onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <section>
        <h2 id="rank-title">修行ランクを上げよう</h2>
        <p>{requiredRank === 1 ? "中級" : "上級"}のお題は「{ranks[requiredRank]}」になると挑戦できます。</p>
        <p>今は「{ranks[rankIndex]}」です。今のランクで選べるお題にあと<strong>{requiredRank * 3 - trainingAttempts.length}回</strong>取り組み、一杯ずつ提出しましょう。</p>
        {inLesson && <p>展示体験のランクは通常モードには引き継がれません。</p>}
        <button className="primary-button full-button" onClick={() => rankRef.current?.close()}>お題に戻る</button>
      </section>
    </dialog>
    <div inert={!!cue} className="phone" ref={phoneRef} data-tabs={tabIndex >= 0 ? "true" : undefined} onTouchStart={startSwipe} onTouchMove={trackSwipe} onTouchEnd={trackSwipe} onTouchCancel={() => { swipe.current = null; }}>

    {screen === "overview" && Overview()}{chapter && Exhibit(chapter)}{screen === "title" && Title()}{screen === "soloHome" && SoloHome()}{screen === "supreme" && SupremeScreen()}{screen === "supremeEdit" && SupremeEditor({ prototype: false })}{screen === "supremePrototype" && SupremeEditor({ prototype: true })}{screen === "supremeCompare" && SupremeCompare()}{screen === "supremeHistory" && SupremeHistory()}{screen === "goal" && GoalScreen()}{screen === "workshop" && WorkshopScreen()}{screen === "masters" && MastersScreen()}{screen === "task" && TaskScreen()}{screen === "register" && RegisterScreen()}{screen === "complete" && CompleteScreen()}{screen === "review" && ReviewScreen()}{screen === "records" && RecordsScreen()}{screen === "compare" && CompareScreen()}{screen === "quickCreate" && QuickCreate()}{screen === "quickAlbum" && QuickAlbum()}{screen === "training" && TrainingHome()}{screen === "trainingDetail" && TrainingDetail()}{screen === "trainingSubmit" && TrainingSubmit()}{screen === "trainingResult" && TrainingResult()}{screen === "trainingRecords" && TrainingRecords()}{screen === "family" && FamilyHome()}{screen === "familyDetail" && FamilyDetail()}{screen === "group" && GroupScreen()}
    {!chapter && screen !== "title" && screen !== "overview" && <nav className="mode-dock" aria-label="メインメニュー">
      {tabs.map(([label, icon, target]) =>
        <button key={label} aria-current={section === (label === "みんな" ? "家族" : label) ? "location" : undefined} className={section === (label === "みんな" ? "家族" : label) ? "active" : ""}
          onClick={() => target === "soloHome" ? openSolo() : setScreen(target)}><Icon name={icon} size={20} />{label}</button>)}
    </nav>}
    {tutorialActive && screen === "soloHome" && TutorialTour()}
    {pendingShare && SharePrompt()}
    {guide && Help()}
  </div></div>;
}
