import { type AnimationEvent, CSSProperties, ChangeEvent, ReactNode, useLayoutEffect, useEffect, useRef, useState } from "react";
import { pulse, pullPage, releasePage, TouchOption, usePageMotion } from "./interaction";
import { ChapterIcon, chapters, stages, type Chapter } from "./TourChapter";
import { ActionTip, ChapterSteps, GuideContext, GuideSwitch } from "./TourGuide";
import { trainingChallenges, type TrainingChallenge, type MasterId, type Difficulty } from "./training";
import { assess, checkBoard, emptyBoard, emptyCheck, factors, isSample, migrateHistory, rankFor, ranks, thresholds, totalExperience, type SelfCheck, type Assessment } from "./experience";
import { ChatIcon, DishChat, personName, otherPerson, type Message, type Person } from "./DishChat";
import { RecipeFields, supremeRows } from "./RecipeFields";
import { SignatureBowl, SignatureRecipe, TrialPlan } from "./BowlPicker";
import { AlbumEntry, type QuickRamen } from "./AlbumEntry";
import { loadPhotos } from "./albumPhotos";
import { DailyRecord, type DailyEntry } from "./DailyRecord";
import { ShareComplete, type ShareReceipt } from "./ShareComplete";
import "./homeBoard.css";
import { MixBowl } from "./MixBowl";
import { bowlSketch } from "./bowlSketch";
import { emptyMix, editTrial, matchingIdea, reasonsFor, sameRecipe, saveTrial, trainingRecipe, trialIdeas, trialPhoto, type TrialIdea } from "./workshop";
import { BowlBuilder } from "./BowlBuilder";
import { PhotoLesson, readPhoto } from "./PhotoLesson";
import type { PhotoMark, PhotoReview } from "./photoReview";
import { ExhibitLesson } from "./ExhibitLesson";
import { RecipeCheck, TasteCheck, ScoreGuide, Breakdown, ScoreReasons } from "./TrainingCheck";


type Screen = "daily" | "purpose" | "overview" | "lesson" | "myBowl" | "exhibitShare" | "title" | "soloHome" | "supreme" | "supremeEdit" | "supremePrototype" | "supremeCompare" | "supremeHistory" | "goal" | "workshop" | "masters" | "task" | "register" | "complete" | "review" | "records" | "compare" | "quickCreate" | "quickAlbum" | "training" | "trainingDetail" | "trainingSubmit" | "trainingResult" | "trainingRecords" | "family" | "familyDetail" | "group";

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

type BowlSource = "mix" | "menu" | "photo" | "lesson";

type SupremeCup = {
  id: string;
  generation: number;
  albumId?: string;
  sketch?: boolean;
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
  messages?: Message[];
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
type PendingShare = { kind: "solo"; id: string } | null;

type TrainingAttempt = {
  assessment?: Assessment;
  photoReview?: PhotoReview & { xp: number };
  carryXp?: number;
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
type TrainingDraft = { check: SelfCheck; challengeId: string; photo: string; ingredients: string; effort: string; impression: string; hintCount: number };

// User-selected images are kept in React state only.  Never put their Data URLs
// in browser storage, so leaving the site removes them from the prototype.
// GitHub Pages の展示会版と発表版は同じオリジンを使用する。
const experienceKey = window.location.pathname.startsWith("/Menka-ippin/presentation/")
  ? "menbiyori-presentation-v1" : "menka-experience-v4";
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
  { id: "yakitori", title: "昨日の焼き鳥しょうゆ", image: "images/training/yakitori.jpg", flavor: "醤油", category: "一般部門", note: "残った焼き鳥を使った一杯", maker: "tomoko", date: "5月18日", registeredAt: "5月18日 19:22", kind: "prototype", reactions: { "これはうまそう！": ["kenta"] } },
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
  reason: "細麺とすだちの香りで、最後までさっぱり楽しめるから",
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
const quickPostId = (id: string) => "family-quick:" + id;
const emptyQuickRamen: QuickRamen = { id: "", title: "", image: "", note: "", date: "" };
const stamps = [
  ["食べてみたい！","食べたい","😋"], ["これはうまそう！","うまそう","🤤"],
  ["個人的に好き！","大好き","😍"], ["至高候補！","至高","👑"],
  ["おかわり！","おかわり","🍜"], ["お見事！","お見事","👏"],
  ["まねしたい！","まねしたい","📝"], ["彩りが素敵！","彩りが素敵","🌸"],
  ["温まるね","温まる","♨️"], ["本格派！","本格派","🏅"],
  ["元気が出る！","元気出る","💪"], ["ありがとう！","ありがとう","💐"],
] as const;

const levels = [
  { name: "初級", skill: "のせる", task: "盛り付けをひと工夫" },
  { name: "中級", skill: "組み合わせる", task: "二つの食材を合わせる" },
  { name: "上級", skill: "仕込む", task: "仕込みから盛り付けまで" },
] as const;

const initialTrainingAttempts: TrainingAttempt[] = [
  { id: "demo-training-1", challengeId: "sesame", image: "images/negi-yoseru.png", ingredients: "カップラーメン、刻みねぎ、ごま油", effort: "ねぎを片側に寄せた", impression: "いつもの一杯より見た目がまとまった", score: 82, date: "5月12日", review: "ねぎを寄せた構図が見本に近いね。香りの感じ方は、あなたの感想として大切に残そう。", good: "ねぎの位置と器の余白", next: "ねぎの高さをもう少しそろえる" },
  { id: "demo-training-2", challengeId: "yakitori", image: "images/training/yakitori.jpg", ingredients: "しょうゆラーメン、焼き鳥、ねぎ", effort: "焼き鳥の向きをそろえた", impression: "残りものでも満足できた", score: 84, date: "5月19日", review: "焼き鳥の向きがそろって、主役がよく見える一杯だね。味は写真から決めず、あなたの感想を記録したよ。", good: "焼き鳥を見やすく並べたこと", next: "ねぎを細かく切って彩りを整える" },
];
const emptyTrainingDraft: TrainingDraft = { check: emptyCheck, challengeId: "", photo: "", ingredients: "", effort: "", impression: "", hintCount: 0 };

function Icon({ name, size = 22 }: { name: "lock" | "back" | "camera" | "book" | "bowl" | "family" | "note" | "user" | "sparkle"; size?: number }) {
  const paths: Record<typeof name, ReactNode> = {
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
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
  return <img className={small ? "master-art small" : "master-art"} src={`images/masters/${id}.jpg`} alt={masters[id].name} />;
}
function Meta({ flavor, category }: { flavor: Flavor; category: Category }) {
  return <div className="bowl-meta"><span>{flavor}</span><span>{category}</span></div>;
}

export default function App() {
  const [screen, showScreen] = useState<Screen>("title");
  const [cue, setCue] = useState(false);
  const [showTips, setShowTips] = useState(true);
  const toggleTips = () => setShowTips(value => !value);
  const inLesson = screen === "lesson";
  const [firstGrade, setFirstGrade] = useState<{ score: number; initialXp: number; image: string; count: number; marks?: PhotoMark[] }>();
  const [board, setBoard] = useState(emptyBoard);
  const [cookingStep, setCookingStep] = useState(0);
  const [lessonMode, setLessonMode] = useState<"photo" | "board" | "manual">("photo");
  const guidedLesson = lessonMode !== "manual";
  const [demoDraft, setDemoDraft] = useState<TrainingDraft>(emptyTrainingDraft);
  const [daily, setDaily] = useState<DailyEntry | null>(null);
  const [demoAttempts, setDemoAttempts] = useState<TrainingAttempt[]>([]);
  const [chosenCup, setChosenCup] = useState<SupremeCup | null>(null);
  const [bestMode, setBestMode] = useState<"sources" | "mix" | "confirm">("sources");
  const [normalBest, setNormalBest] = useState<SupremeCup | null>(null);
  const [editingBest, setEditingBest] = useState(false);
  const [mix, setMix] = useState(emptyMix);
  const [startingBowl, setStartingBowl] = useState<{
    source: BowlSource; cup: SupremeCup; trials: SupremePrototype[];
  } | null>(null);
  const [compareIndex, setCompareIndex] = useState(0);
  const [includeLesson, setIncludeLesson] = useState(false);
  const [receipt, setReceipt] = useState<ShareReceipt | null>(null);
  const [trialIdea, setTrialIdea] = useState<TrialIdea>();
  const inWorkshop = screen === "myBowl";
  const [stampMessage, setStampMessage] = useState("");
  const chapter = stages.find(stage => stage === screen);

  const feedScroll = useRef(0);
  const restoreFeed = useRef(false);
  const setScreen = (next: Screen) => {
    if (next === screen) return;
    if (next !== "supreme") setEditingBest(false);
    if (next === "supreme" || next === "purpose") { setBestMode("sources"); setMix(emptyMix); setNormalBest(null); }
    if (next === "familyDetail") feedScroll.current = screen === "family" ? window.scrollY : 0;
    restoreFeed.current = screen === "familyDetail" && next === "family";
    const stage = stages.find(item => item === next);
    if ((chapter || screen === "overview") && !stage && next !== "overview") {
      setFirstGrade(undefined);
      setDaily(null);
      setMix(emptyMix);
      setDemoAttempts([]);
      setDemoDraft(emptyTrainingDraft);
      setChosenCup(null);
      setStartingBowl(null);
      setTrialIdea(undefined);
      setSupremePrototype(null);
      setSupremeForm(emptySupremeCup);
    }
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
  const [photoWarning, setPhotoWarning] = useState(false);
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
  const [group, setGroup] = useState<FamilyGroup>({ name: "山岡家の麺仲間", code: "HIYORI-4721", joined: true });
  const [groupName, setGroupName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [inviteCopied, setInviteCopied] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [otherIngredient, setOtherIngredient] = useState("");
  const cameraInput = useRef<HTMLInputElement>(null);
  const albumInput = useRef<HTMLInputElement>(null);
  const trainingCameraInput = useRef<HTMLInputElement>(null);
  const trainingAlbumInput = useRef<HTMLInputElement>(null);
  const supremePhotoInput = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const tutorialTargets = useRef<Array<HTMLButtonElement | null>>([]);
  const [saveFailed, setSaveFailed] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {

      const saved = localStorage.getItem(experienceKey);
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
        setTrainingAttempts(migrateHistory<TrainingAttempt>(data.trainingAttempts ?? initialTrainingAttempts));
        setOrdinaryDraft({ ...emptyTrainingDraft, ...(data.trainingDraft ?? {}) });
        const storedSupremeCups = data.supremeCups ?? [initialSupremeCup];
        setSupremeCups(storedSupremeCups.map(mergeIngredients));
        setCurrentSupremeId(data.currentSupremeId ?? storedSupremeCups[storedSupremeCups.length - 1]?.id ?? initialSupremeCup.id);
        setSupremeTrials((data.supremeTrials ?? []).map(mergeIngredients));
        setNextSupremeIdeas(data.nextSupremeIdeas ?? []);
        setRememberedTips(data.rememberedTips ?? []);
        setGroup(data.group ?? { name: "山岡家の麺仲間", code: "HIYORI-4721", joined: true });
      }
    } catch {
      // The prototype can still start from its exhibition data.
    }
    setHydrated(true);
  }, []);

  // 復元するのは通常のアルバムで保存を選んだ写真だけ。投稿の画像も同じ記録を参照する。
  useEffect(() => {
    const ids = quickRamens.filter(item => item.photoSaved && !item.image).map(item => item.id);
    if (!ids.length) { setPhotoWarning(false); return; }
    let cancelled = false;
    loadPhotos(ids).then(photos => {
      if (cancelled) return;
      setPhotoWarning(photos.size < ids.length);
      if (!photos.size) return;
      setQuickRamens(items => items.map(item => item.photoSaved && !item.image && photos.has(item.id)
        ? { ...item, image: photos.get(item.id)! } : item));
      setFamilyDishes(items => items.map(dish => {
        const image = dish.sourceId?.startsWith("quick:") && photos.get(dish.sourceId.slice(6));
        return image ? { ...dish, image } : dish;
      }));
    }).catch(() => { if (!cancelled) setPhotoWarning(true); });
    return () => { cancelled = true; };
  }, [quickRamens]);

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
      try {
        localStorage.setItem(experienceKey, JSON.stringify(experience));
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    }
  }, [hydrated, soloRecords, familyDishes, draft, savedDrafts, goals, goalPlans, learnedTips, quickRamens, ordinaryAttempts, ordinaryDraft, supremeCups, currentSupremeId, supremeTrials, nextSupremeIdeas, rememberedTips, group]);

  useEffect(() => {
    const clearUploadedImagesOnLeave = () => {
      // This also cleans up data saved by an older version of the prototype.
      const saved = localStorage.getItem(experienceKey);
      if (saved) {
        try {
          localStorage.setItem(experienceKey, JSON.stringify(stripUploadedImages(JSON.parse(saved))));
        } catch {
          localStorage.removeItem(experienceKey);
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
  const selectedBest = supremeCups.find((item) => item.id === currentSupremeId) ?? supremeCups[supremeCups.length - 1];
  const currentSupreme = selectedBest?.albumId ? { ...selectedBest, image: quickRamens.find(r=>r.id===selectedBest.albumId)?.image ?? "" }
    : selectedBest?.sketch ? { ...selectedBest, image:bowlSketch(selectedBest) } : selectedBest;
  const trainingLearning = selectedTraining.id === "sesame"
    ? { label: "香味油", current: currentSupreme?.aromaticOil || "なし", trial: "ごま油をひとたらし", tip: "ごま油を最後に加えることで、香ばしさを楽しめる。", message: "この香りが気に入ったなら、いつもの一杯にも取り入れてみないか？" }
    : { label: "今回の工夫", current: "まだ取り入れていない", trial: selectedTraining.focus, tip: selectedTraining.hints[0], message: "気に入った工夫だけ、次の一杯で試してみよう。" };
  const [reviewing, setReviewing] = useState(false);
  const changeCheck = (fields: Partial<SelfCheck>) => setTrainingDraft(current => ({
    ...current, check: { ...current.check, ...fields },
  }));
  const xp = totalExperience(trainingAttempts);
  const rankIndex = rankFor(xp);
  const nextRankAt = thresholds[rankIndex + 1];
  const rankProgress = nextRankAt ? 100 * (xp - thresholds[rankIndex]) / (nextRankAt - thresholds[rankIndex]) : 100;
  const [ordinaryLevel, setOrdinaryLevel] = useState<Difficulty>("初級");
  const [demoLevel, setDemoLevel] = useState<Difficulty>("初級");
  const difficulty = inLesson ? demoLevel : ordinaryLevel;
  const setDifficulty = inLesson ? setDemoLevel : setOrdinaryLevel;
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
    if (screen === "supreme" && editingBest) {
      if (bestMode === "sources") setEditingBest(false);
      else setBestMode("sources");
      window.scrollTo(0,0);
      return;
    }
    if (screen === "trainingSubmit" && reviewing) { setReviewing(false); return; }
    const map: Partial<Record<Screen, Screen>> = {
      soloHome: "title", supreme: "soloHome", supremeEdit: "supreme", supremePrototype: "supreme", supremeCompare: "supremePrototype", supremeHistory: "supreme", goal: "soloHome", workshop: "soloHome", masters: "soloHome", task: !draft.choice ? "family" : draft.freeform ? "workshop" : "masters", register: "task", complete: "register", review: "records",
      records: "soloHome", compare: "review", family: "soloHome",
      familyDetail: "family", group: "family",
      training: "soloHome", trainingDetail: "training", trainingSubmit: "trainingDetail", trainingResult: "training", trainingRecords: "training",
      quickCreate: quickDraft.shared && !quickDraft.id ? "family" : fromAlbum ? "quickAlbum" : "soloHome", quickAlbum: "soloHome",
    };
    setScreen(map[screen] ?? "soloHome");
  };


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

  const chooseSupremeFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setSupremeForm((current) => ({ ...current, albumId: undefined, sketch:false, image: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const openSupremeEditor = (prototype = false, idea?: TrialIdea) => {
    const base = inWorkshop ? starter : currentSupreme ?? emptySupremeCup;
    const draft = { ...base, id: prototype ? `prototype-${Date.now()}` : base.id };
    const form = idea ? editTrial(base, draft, idea.field, idea.value) : draft;
    setTrialIdea(idea);
    setSupremeForm(form);
    if (prototype) {
      setSupremePrototype({ ...form, baseId: base.id, reflection: "" });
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
    if (inWorkshop) {
      const saved = saveTrial(starter, trials, next);
      if (!startingBowl || !saved) return;
      setStartingBowl({ ...startingBowl, trials: saved.trials });
      setCompareIndex(saved.compareIndex);
      move(6);
      return;
    }
    setSupremeTrials((current) => [next, ...current.filter((item) => item.id !== next.id)]);
    setScreen("supremeCompare");

  };

  const promoteSupremePrototype = () => {
    if (!supremePrototype) return;
    const next: SupremeCup = {
      ...supremePrototype,
      id: `supreme-${Date.now()}`,
      generation: Math.max(0, ...supremeCups.map((item) => item.generation)) + 1,
      reason: supremePrototype.reflection || "試作を食べ比べて、自分の理想に近づいたため",
      date: new Date().toLocaleDateString("ja-JP"),
    };
    delete (next as Partial<SupremePrototype>).reflection;
    delete (next as Partial<SupremePrototype>).baseId;
    setSupremeCups((current) => [...current, next]);
    setCurrentSupremeId(next.id);
    setNextSupremeIdeas((current) => current.filter((item) => !next.aromaticOil.includes("ごま油") || !item.includes("ごま油")));
    setShareUpdatePrompt(familyDishes.some((dish) => dish.sourceId === "supreme-current"));
    setScreen("supreme");

  };

  const shareCurrentSupreme = () => {
    if (!currentSupreme) return;
    const existing = familyDishes.find(item => item.sourceId === "supreme-current");
    const dish: FamilyDish = {
      id: existing?.id ?? `supreme-share-${Date.now()}`,
      sourceId: "supreme-current",
      title: currentSupreme.title,
      image: currentSupreme.image,
      flavor: flavorForSupreme(currentSupreme.soup),
      category: "一般部門",
      note: currentSupreme.commitment,
      maker: existing?.maker ?? person,
      date: new Date().toLocaleDateString("ja-JP"),
      registeredAt: new Date().toLocaleString("ja-JP", { dateStyle: "short", timeStyle: "short" }),
      kind: "signature",
      reactions: existing?.reactions ?? {},
      messages: existing?.messages,
      supreme: currentSupreme,
    };
    setFamilyDishes((current) => current.some((item) => item.sourceId === "supreme-current")
      ? current.map((item) => item.sourceId === "supreme-current" ? dish : item)
      : [dish, ...current]);
    setShareUpdatePrompt(false);
    setReceipt({ cups: [dish], updated: !!existing });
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
        id: existing?.id ?? quickPostId(item.id),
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
        messages: existing?.messages,
      };
      return existing ? current.map((record) => record.sourceId === sourceId ? dish : record) : [dish, ...current];
    });
    setQuickRamens((current) => current.map((record) => record.id === item.id ? { ...record, shared: true } : record));
  };

  const publishQuick = (item: QuickRamen, openPost: boolean) => {
    upsertQuickShare(item);
    setReceipt({ cups: [item], postId: openPost ? quickPostId(item.id) : undefined });
  };

  const saveQuickRamen = (item: QuickRamen) => {
    setQuickRamens(current => quickDraft.id
      ? current.map(record => record.id === item.id ? item : record)
      : [item, ...current]);
    setSavedQuickId(item.id);
    if (!quickDraft.id && item.shared) {
      publishQuick(item, true);
      return;
    }
    if (item.shared) upsertQuickShare(item);
    setQuickDraft(emptyQuickRamen);
    setScreen("quickAlbum");
  };

  const applyGoalPlan = (plan: GoalPlan) => {
    setDraft((current) => ({ ...current, goal: plan.name, targetSoup: plan.soup, soup: plan.soup, flavor: flavorFromSoup(plan.soup, current.flavor), targetTraits: plan.traits, priorities: plan.priorities, otherTrait: plan.otherTrait }));
  };

  const startTraining = (challenge: TrainingChallenge) => {
    const required = levels.findIndex(level => level.name === challenge.difficulty);
    if (rankIndex < required) {
      setRequiredRank(required);
      rankRef.current?.showModal();
      return;
    }
    setReviewing(false);
    setDifficulty(challenge.difficulty);
    if (inLesson) {
      setLessonMode("photo");
      setFirstGrade(undefined);
      setBoard(emptyBoard);
      setCookingStep(0);
      setDemoDraft({ ...emptyTrainingDraft, challengeId: challenge.id });
      move(1);
      return;
    }
    setSelectedTrainingId(challenge.id);
    setTrainingDraft({ ...emptyTrainingDraft, challengeId: challenge.id });
    setScreen("trainingDetail");

  };

  const previousBest = trainingAttempts.reduce((best, item) =>
    (item.assessment || item.photoReview) && item.challengeId === selectedTraining.id ? Math.max(best, item.score) : best, 0);

  const recordDemo = (attempt: TrainingAttempt) => {
    // サンプル写真と持ち込み写真は採点項目が異なる。比較は同じ方法の中だけで行う。
    const sameMethod = (attempt.photoReview?.source === "upload") === (latestTrainingAttempt?.photoReview?.source === "upload");
    const first = sameMethod ? firstGrade : undefined;
    if (guidedLesson) setFirstGrade(first
      ? { ...first, count: first.count + 1 }
      : { score: attempt.score, image: attempt.image, initialXp: xp, count: 1, marks: attempt.photoReview?.marks });
    setDemoMessages({});
    setMarks([]);
    setShared([]);
    // 比較用の初回と、共有用の最新の写真だけを保持する。
    setDemoAttempts(current => [attempt, ...current.map(item => item.image ? { ...item, image: "" } : item)]);
    setChosenCup(null);
    setStartingBowl(null);
    move(guidedLesson && !first ? 2 : 3);
  };

  const submitPhoto = (image: string, result: PhotoReview) => {
    const earned = Math.max(0, result.score - previousBest) * factors[selectedTraining.difficulty];
    recordDemo({
      id: "photo-" + Date.now(), challengeId: selectedTraining.id, image,
      photoReview: { ...result, xp: earned }, score: result.score, next: result.next,
      review: result.source === "upload" ? "写真の参考点" : "サンプルの講評例",
      ingredients: "", effort: "", impression: "", good: "", date: "デモ中",
    });
  };

  const submitTraining = (bowlPhoto?: string) => {
    const building = inLesson && lessonMode === "board";
    const check = building ? checkBoard(selectedTraining, board) : trainingDraft.check;
    const image = building ? bowlPhoto : trainingDraft.photo;
    if (!image || !check.soup || (!building && !reviewing)) return;
    const assessment = assess(selectedTraining, check, previousBest);
    const attempt: TrainingAttempt = {
      id: `training-${Date.now()}`,
      challengeId: selectedTraining.id,
      image,
      assessment,
      ingredients: check.board ? [check.soup, ...check.board.toppings.map(item => item.name)].join("、") : [check.soup, check.main && selectedTraining.ingredients[1],
        check.garnish && selectedTraining.ingredients[2], trainingDraft.ingredients.trim()].filter(Boolean).join("、"),
      effort: trainingDraft.effort.trim(),
      impression: trainingDraft.impression.trim(),
      score: assessment.score,
      date: new Date().toLocaleDateString("ja-JP"),
      review: "自分でチェックした内容に基づく修行の参考点です。",
      good: selectedTraining.focus,
      next: assessment.next,
    };
    setReviewing(false);
    if (inLesson) {
      recordDemo(attempt);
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
    const soup = latestTrainingAttempt.assessment?.check.soup;
    const dish: FamilyDish = {
      id: `training-share-${latestTrainingAttempt.id}`,
      sourceId: `training:${latestTrainingAttempt.id}`,
      title: selectedTraining.title,
      image: latestTrainingAttempt.image,
      flavor: soup === "塩" || soup === "醤油" || soup === "味噌" || soup === "豚骨" ? soup : "その他",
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
    setReceipt({ cups: [dish] });
    setTrainingAttempts((current) => current.map((item) => item.id === latestTrainingAttempt.id ? { ...item, shared: true } : item));
  };

  const useSample = () => {
    const sample = draft.master === "maki" && draft.choice.includes("焼き鳥") ? "images/training/yakitori.jpg" : draft.master === "hana" && draft.choice.includes("散ら") ? "images/negi-chirasu.png" : "images/negi-yoseru.png";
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
        messages: existing?.messages,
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
    setReceipt({ cups: [dish], postId: dish.id });
  };

  const shareSolo = (record: SoloRecord) => {
    upsertSoloShare(record);
    setReceipt({ cups: [record] });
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
  const [demoMessages, setDemoMessages] = useState<Record<string, Message[]>>({});
  const [demoPostId, setDemoPostId] = useState("");
  const [marks, setMarks] = useState<string[]>([]);
  const [stampOpen, setStampOpen] = useState(false);
  const move = (index: number) => {
    if (page === 2 && reviewing && index === 1) { setReviewing(false); return; }
    if (page === 9 && index === 10) feedScroll.current = window.scrollY;
    if (page === 10 && index === 9) restoreFeed.current = true;
    setPage(index);
    setStampOpen(false);
    setStampMessage("");
    setScreen(index < 0 ? "daily" : index < 4 ? "lesson" : index < 8 ? "myBowl" : "exhibitShare");
  };
  const retryBowl = (step?: number) => {
    const check = checkBoard(selectedTraining, board);
    const needed = check.soup !== selectedTraining.soup ? 0
      : !check.main || !check.garnish || !check.arrangement || !check.appetizing ? 1
      : check.finished.length !== selectedTraining.steps.length ? 2
      : check.technique !== selectedTraining.quiz.answer ? 3 : 0;
    setCookingStep(step ?? needed);
    move(1);
  };
  const previousPage = () => {
    if (inLesson && guidedLesson) {
      if (page === 1 && lessonMode === "board" && cookingStep > 0) { setCookingStep(cookingStep - 1); return; }
      if (page === 1 && lessonMode === "board" && !firstGrade) { setLessonMode("photo"); return; }
      if (page === 1 && firstGrade) { move(firstGrade.count === 1 ? 2 : 3); return; }
      if (page === 2 || page === 3) { move(0); return; }
    }
    if (page === 7 && trials.length === 0) { move(4); return; }
    if (page === 4 && !startingBowl && bestMode === "mix") { setBestMode("sources"); return; }
    if (page === 4 && startingBowl) { setStartingBowl(null); return; }
    if (screen === "daily") {
      if (daily && !daily.saved) setDaily(null);
      else setScreen("overview");
      return;
    }
    move(page - 1);
  };
  useLayoutEffect(() => {
    window.scrollTo(0, restoreFeed.current ? feedScroll.current : 0);
    restoreFeed.current = false;
    if (screen === "family" || (chapter && page === 9)) feedScroll.current = 0;
  }, [screen, page, reviewing, cookingStep, chapter, lessonMode, startingBowl?.cup.id, bestMode, editingBest, daily?.image, daily?.saved]);
  const score = demoAttempts[0]?.score ?? 0;
  const lessonResult = latestTrainingAttempt?.photoReview ?? latestTrainingAttempt?.assessment;
  const unlockedLevel = firstGrade && rankFor(firstGrade.initialXp) < rankIndex ? levels[rankIndex]?.name : undefined;
  const continueTraining = () => {
    if (unlockedLevel) setDemoLevel(unlockedLevel);
    move(0);
  };
  const chooseDemoCup = (cup: SupremeCup) => {
    setChosenCup(current => current && sameRecipe(current, cup) && current.image === cup.image
      ? { ...cup, commitment: current.commitment }
      : { ...cup, commitment: cup.commitment === starter.commitment ? "" : cup.commitment });
    move(7);
  };
  const confirmDemoCup = () => {
    if (!chosenCup?.title.trim() || !chosenCup.commitment.trim()) return;
    setChosenCup({ ...chosenCup, title: chosenCup.title.trim(), commitment: chosenCup.commitment.trim() });
    setIncludeLesson(false);
    setShared([]);
    setDemoMessages(current => ({ ...current, "exhibit-mine": [] }));
    setMarks([]);
    move(8);
  };
  const lessonCup: SupremeCup = { ...emptySupremeCup, ...trainingRecipe(selectedTraining, latestTrainingAttempt) };
  const starter = startingBowl?.cup ?? lessonCup;
  const fromLesson = startingBowl?.source === "lesson";
  const ownPhoto = startingBowl?.source === "photo";
  const mixed = startingBowl?.source === "mix";
  const workshopPreview = (cup: SupremeCup) => mixed && cup.image === starter.image ? bowlSketch(cup) : trialPhoto(starter, cup);
  const baseLabel = mixed ? "最初の配合" : fromLesson ? "修行の一杯" : ownPhoto ? "自分の一杯" : "土台の一杯";
  const practicedLessons = [...new Set(demoAttempts.map(item => item.challengeId))]
    .map(id => trainingChallenges.find(dish => dish.id === id))
    .filter((dish): dish is TrainingChallenge => !!dish);
  const trials = startingBowl?.trials ?? [];
  const startBowl = (source: BowlSource, cup: SupremeCup) => {
    setStartingBowl({ source, cup, trials: [] });
    setCompareIndex(0);
    setChosenCup(null);
    setTrialIdea(undefined);
    setSupremePrototype(null);
    setSupremeForm(emptySupremeCup);
  };
  const finalCup = chosenCup ?? starter;
  const keptLesson = finalCup.id === lessonCup.id;
  const personalTouch = finalCup.commitment.trim();
  const finalIdea = matchingIdea(starter, finalCup);
  const caption = mixed && finalCup.image.startsWith("data:image/svg+xml") ? "レシピのイメージ" : finalCup.id === starter.id ? (fromLesson ? "修行の一杯" : starter.image === daily?.image ? "日々の記録" : "自分の写真")
    : finalCup.image === starter.image ? "写真は試作前の一杯" : finalIdea?.preview === finalCup.image ? "試作イメージ" : "試作の写真";
  const lessonPhoto = latestTrainingAttempt?.photoReview;
  const lessonScore = (guidedLesson && firstGrade && firstGrade.count > 1 ? firstGrade.score + "点 → " : "") + score + "点";
  const lessonPost = lessonPhoto?.source === "after"
    ? selectedTraining.plating + "よ。"
    : masters[selectedTraining.master].name + "の「" + selectedTraining.shortTitle + "」に挑戦したよ。";
  const bowls = [
    { id: "lesson", label: "師匠との一杯", name: selectedTraining.title, image: latestTrainingAttempt?.image || selectedTraining.image,
      note: lessonPost },
    { id: "mine", label: "私の一杯", name: finalCup.title, image: finalCup.image, note: personalTouch },
  ];
  const shareChoices = keptLesson ? [bowls[1]] : [bowls[1], bowls[0]];
  const posted = shareChoices.filter(bowl => shared.includes(bowl.id));
  const publishedDaily: FamilyDish[] = daily?.shared ? [{
    id: "exhibit-daily", maker: person, title: daily.title, image: daily.image,
    date: "昼の記録", note: daily.memo, flavor: "その他", category: "一般部門",
  }] : [];
  const sharedCount = posted.length + publishedDaily.length;
  const example: FamilyDish = {
    ...(initialFamily.find(dish => dish.id !== selectedTraining.id && bowls.every(bowl => bowl.image !== dish.image && bowl.name !== dish.title)) ?? initialFamily[0]),
    maker: person === "tomoko" ? "kenta" : "tomoko", date: "投稿例", registeredAt: "子どもの投稿例",
    score: undefined, kind: "prototype",
    reactions: Object.fromEntries(marks.map(mark => [mark, [person]])),
  };
  const exhibitPosts: FamilyDish[] = [example, ...posted.map((bowl): FamilyDish => ({
    id: "exhibit-" + bowl.id, title: bowl.name, image: bowl.image, maker: person,
    date: "たった今", note: bowl.note, flavor: "その他", category: "一般部門",
  })), ...publishedDaily];
  const demoPost = exhibitPosts.find(dish => dish.id === demoPostId) ?? example;
  const demoChatCount = exhibitPosts.reduce((sum, dish) =>
    sum + (demoMessages[dish.id] ?? []).filter(message => !message.example).length, 0);
  const replyExamples = (demoMessages[demoPost.id] ?? []).filter(message => message.example);
  const lastReply = replyExamples[replyExamples.length - 1];
  const sendChat = (dish: FamilyDish, text: string) => {
    const time = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
    const message: Message = { author: person, text, time };
    if (chapter) {
      const tips: Record<string, string> = {
        egg: "溶き卵を少しずつ回し入れたよ。",
        sudachi: "すだちは食べる直前に少し絞るよ。",
        yakitori: "焼き鳥の焼き目が見えるように並べたよ。",
      };
      const reply = dish.maker === person
        ? /一緒に/.test(text) ? "うん！ 今度帰ったら一緒に作ろう！"
          : /盛り付け/.test(text) ? "おいしそう！ 今度は私の分も作ってほしいな。" : "今度その一杯、食べてみたい！"
        : /コツ|こつ|作り方|どうやって/.test(text) ? tips[dish.id] : "ありがとう！ 今度一緒に作ろう。";
      setDemoMessages(current => ({ ...current, [dish.id]: [
        ...(current[dish.id] ?? []), message, { author: otherPerson(person), text: reply, time, example: true },
      ] }));
    } else {
      setFamilyDishes(current => current.map(item => item.id === dish.id ?
        { ...item, messages: [...(item.messages ?? []), message] } : item));
    }
  };
  const removeChat = (dish: FamilyDish, message: Message) => {
    if (chapter || message.author !== person) return;
    setFamilyDishes(current => current.map(item => item.id === dish.id ?
      { ...item, messages: item.messages?.filter(entry => entry !== message) } : item));
  };
  const StampTray = (dish: FamilyDish) => <section className="ink-tray">
    <h2>{personName(dish.maker)}さんにスタンプを送ろう</h2>
    <p role="status">{stampMessage || "好きな絵柄をタップ。もう一度押すと取り消せます。"}</p>
    <ActionTip when={stampOpen && !marks.length && !demoChatCount} reveal>好きなスタンプをタップ</ActionTip>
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
  const activeTab = tabs.findIndex(([name]) => (name === "みんな" ? "家族" : name) === section);
  usePageMotion(phoneRef, { screen, tab: tabIndex, page: chapter ? page : 0, step: inLesson ? cookingStep : 0, reviewing });
  const swipe = useRef<{ x: number; y: number; scroll: number; index: number; peak: number } | null>(null);
  const endSwipe = () => {
    swipe.current = null;
    if (phoneRef.current) releasePage(phoneRef.current);
  };
  const startSwipe = (event: React.TouchEvent<HTMLDivElement>) => {
    endSwipe();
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
      endSwipe();
      return;
    }
    start.peak = Math.max(start.peak, Math.abs(dx));
    if (event.type !== "touchend") {
      if (Math.abs(dx) > 12) pullPage(event.currentTarget, dx);
      return;
    }
    endSwipe();
    if (start.index !== tabIndex || event.touches.length || Math.abs(dx) < Math.max(82, event.currentTarget.clientWidth * .25) || Math.abs(dx) < dy * 4) return;
    const destination = tabs[tabIndex + (dx < 0 ? 1 : -1)];
    if (destination) {
      pulse();
      if (destination[2] === "soloHome") openSolo();
      else setScreen(destination[2]);
    }
  };

  const previewRef = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<{src: string; title: string} | null>(null);
  const hintRef = useRef<HTMLDialogElement>(null);
  const rankRef = useRef<HTMLDialogElement>(null);
  const [requiredRank, setRequiredRank] = useState(1);
  const viewPhoto = (src: string, title: string) => <button type="button" className="view-photo" aria-label={title + "の写真全体を見る"} aria-haspopup="dialog" onClick={() => {
    setPreview({src, title});
    previewRef.current?.showModal();
  }} />;
  const helpRef = useRef<HTMLDialogElement>(null);
  const guides = [
    ["写真をタップしてお題を選ぶ", "初級は1工程、中級は2工程、上級は3工程。経験値（XP）で鍵が開きます。"],
    ["見本とヒントを確認", "食材と手順を確認しましょう。ヒントは全部見ても減点されません。"],
    reviewing
      ? ["仕上げと食べ比べ", "見本を見て、できたことを選びます。食べ比べは見本の回答で試せます。デモ中の点数や経験値は保存されません。"]
      : ["写真と具材を確認", "デモでは見本の写真と具材を用意しました。そのまま次に進めます。"],
    ["参考点と経験値", "具材・スープ・手順・盛り付け・師匠の一問・食べ比べの合計が参考点です。写真や味を自動で判定する機能はありません。"],
    ["今の一番を選ぶ", "日々の記録や修行の一杯をそのまま登録できます。新しく材料を選んで作ることも、さらに試作することもできます。"],
    ["レシピを磨く", "麺や具材、仕上げなどをひとつ変えます。名前や写真も自分で変えられます。"],
    ["試作を比べる", "左と右でレシピの違いを見比べます。まだ理想の味でなければ、もう一度試作できます。"],
    ["自分にとって一番の理由", "こだわりを選ぶか、自分の言葉で入力しましょう。「私の一杯」に決めたら、次の章で家族に共有できます。"],
    ["家族に共有", "一杯の画像と一番の理由、入力したレシピを共有します。試作メモは載りません。修行の一杯も一緒に載せられます。共有後に「みんなの投稿を見る」を押してください。"],
    ["一杯を選んでチャットを開く", "子どもの投稿を開いて、感想やスタンプを送りましょう。自分の投稿でも会話できます。返信はデモ用の見本です。"],
    ["感想を送ってみよう", "短い例文は押すだけで送れます。自分で入力して送信しても、スタンプを選んでも、まとめに進めます。返事はデモ用の例です。"],
    ["チュートリアルのあとに", "デモ中の試作、チャット、スタンプは通常の記録には保存されません。"],
  ];
  const regularGuide: Partial<Record<Screen,string[]>> = {
    training: guides[0], trainingDetail: guides[1], trainingResult: guides[3],
    trainingSubmit: ["一杯を提出する", "写真、使ったスープ、具材を選び、手順・盛り付けを確認して、師匠の一問に答えます。食べ比べは任意です。写真は再読み込みで消えます。"],
    trainingRecords: ["修行の記録", "お題ごとの参考点と工夫を振り返れます。サンプルの記録も含まれます。"],
    supreme: ["私の一杯","アルバムや修行の一杯をそのまま選ぶか、新しく作って登録します。以前の一杯は履歴から確認できます。"], supremePrototype: ["材料を変えて試作", "たとえば「麺」を選んで太麺を試しましょう。変更した項目には印が付きます。「元に戻す」でその項目だけ戻せます。"], supremeCompare: ["二杯を比べる", "試作と元のレシピを見て、残したい一杯を選びましょう。"],
    supremeEdit: ["私の一杯を編集", "変えたい項目をタップして、候補を選ぶか自由に入力します。変更した項目は個別に元に戻せます。"],
    quickCreate: ["一杯を記録する", "撮影するか端末の写真を選び、名前を付けて保存します。写真も残したい場合はチェックを入れます。記録はアルバムで開けます。"],
    quickAlbum: ["アルバム", "記録を押すと名前やメモを編集できます。新しい一杯は上の登録ボタンから追加できます。"],
    family: ["みんなの投稿", "「一杯を投稿」から写真やアルバムの記録を共有できます。一杯を押すとチャットが開きます。表示はこのブラウザー内だけです。"],
    familyDetail: ["一杯ごとのチャット", "例文をタップするか、自分で入力して送信。名前を切り替えると同じブラウザーで返事を試せます。家族の投稿にはスタンプも送れます。"],
  };
  const lessonGuide = [
    guides[0],
    [["スープを選ぶ", "具材を丼に置く", "手順を選ぶ", "仕上がりを確認して提出"][cookingStep], "1杯目はスープを選んだら具なしでも提出できます。盛り付けは具をタップしてから丼の位置を選ぶか、指で運びます。手順と師匠の一問を選び、提出後に採点の理由を確認しましょう。"],
    ["師匠の指摘を確認", "採点の理由にある「直す」から、気になる工程に直接戻れます。指摘を直すときは、今作った丼をそのまま使えます。"],
    ["最初の一杯と比較", "点数は選んだスープ・具材・位置・手順・一問の合計。デモでは食べ比べを省くため最高90点です。何度でも作り直せます。"],
  ];
  const photoGuide = [
    ["師匠のお題を選ぶ", "1杯目を提出して、師匠からアドバイスをもらいます。2杯目では、工夫したところを写真と点数で比べてみましょう。"],
    [firstGrade ? "もう一杯、写真で挑戦" : "一杯の写真を提出", "丼を中央に入れて撮影するか、写真を選んで師匠に提出します。端末内で見本と色や明暗を比べます。サンプル写真なら、具材や盛り付けの講評例を読めます。"],
    ["師匠の助言を確認", "90点以上で合格です。採点の理由を読み、助言を試した2杯目を提出して、1杯目と比べましょう。"],
    ["最初の一杯と比較", "同じ採点方法での最初の一杯と比べます。100点満点で、再提出は自己ベストの更新分だけ経験値になります。"],
  ];
  const guide = screen === "daily"
    ? ["ラーメンを作る", "昼食の写真を選び、一杯の名前を確認して記録します。工夫を添えたり、家族に共有したりできます。この記録をそのまま「私の一杯」に選べます。"]
    : chapter ? (inLesson && guidedLesson
    ? (lessonMode === "photo" ? photoGuide : lessonGuide)[page === 3 && firstGrade?.count === 1 ? 2 : page]
    : guides[page]) : regularGuide[screen];
  const openHelp = () => {
    const dialog = helpRef.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.querySelector("h2")?.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  };
  const helpButton = <button className="context-help" onClick={openHelp} aria-haspopup="dialog">？ 使い方</button>;
  const Help = () => <dialog className="context-sheet" ref={helpRef} aria-labelledby="guide-title"
    onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <article><h2 id="guide-title" tabIndex={-1}>{guide?.[0]}</h2><p>{guide?.[1]}</p>
      {(inLesson || screen.startsWith("training")) && <>
        <h3>現在は「{ranks[rankIndex]}」・{xp} XP</h3>
        <p>お題の最高点を初級は1倍、中級は2倍、上級は3倍して加算。再挑戦は更新分だけです。</p>
        <ol>{ranks.map((rank,i) => <li key={rank} aria-current={rankIndex === i ? "step" : undefined}><span>{thresholds[i]} XP</span><strong>{rank}</strong>{["初級から開始","中級が開く","上級が開く","全級に挑戦","最高ランク"][i]}</li>)}</ol>
        <p>{nextRankAt && "次の「"+ranks[rankIndex+1]+"」まであと"+(nextRankAt-xp)+" XP。"}{inLesson ? "デモの経験値は通常モードには引き継がれません。" : "見本の記録にXPはつきません。以前のランクは引き継ぎます。"}</p>
      </>}
      <TouchOption />
      <button className="primary-button" onClick={() => helpRef.current?.close()}>閉じて続ける</button>
    </article>
  </dialog>;

  const lessonDone = page > 1 && firstGrade && (firstGrade.count > 1 || score >= 90);
  const submittingNewPhoto = page === 1 && latestTrainingAttempt?.photoReview?.source === "after";
  const lessonPhase = page === 0 ? 0 : !firstGrade || submittingNewPhoto ? 1 : lessonDone ? 3 : 2;
  const sharePhase = page === 10 && (marks.length || demoChatCount) ? 3 : page - 8;
  const workshopPhase = page === 4 && !startingBowl ? 0 : page <= 6 ? 1 : 2;
  const phase = screen === "daily" ? daily?.saved ? 3 : daily ? 1 : 0 : inLesson ? lessonPhase : inWorkshop ? workshopPhase : sharePhase;

  const Exhibit = (step: Chapter) => <GuideContext.Provider value={showTips}>
    <div className="museum guided" role="region" aria-label="チュートリアル">
    <header><button onClick={previousPage}>‹ 戻る</button>
      <strong>{page === 11 ? "チュートリアル完了" : <><ChapterIcon stage={step} master={page > 0 ? selectedTraining.master : undefined} />{stages.indexOf(step)+1} / {stages.length}　{chapters[step].title}</>}</strong>{page === 11 ? <span style={{ width: 42 }} /> : <button onClick={openSolo}>ホーム</button>}</header>
    <div className="chapter-line">{stages.map((item,i) => <i key={item} className={i <= stages.indexOf(step) ? "filled" : ""}/>)}</div>
    {page !== 11 && <div className="tour-toolbar">
      {inLesson && page > 0 && lessonMode !== "photo"
        ? <strong>{guide?.[0]}</strong> : <ChapterSteps stage={step} current={phase} />}
      <GuideSwitch enabled={showTips} toggle={toggleTips} compact />
      {helpButton}
    </div>}
    {step === "daily" && <DailyRecord entry={daily} change={setDaily} next={() => move(0)} share={entry => {
      setDaily({ ...entry, shared: true });
      setReceipt({ demo: true, daily: true, cups: [{ title: entry.title, image: entry.image }] });
    }} />}
    {page === 0 && TrainingHome()}
    {inLesson && page === 1 && lessonMode === "photo" && <PhotoLesson
      dish={selectedTraining} round={(firstGrade?.count ?? 0) + 1}
      portrait={<MasterPortrait id={selectedTraining.master} small />} master={masters[selectedTraining.master].name}
      previous={firstGrade && latestTrainingAttempt?.photoReview
        ? { image: latestTrainingAttempt.image, result: latestTrainingAttempt.photoReview } : undefined}
      submit={submitPhoto} board={() => setLessonMode("board")} />}
    {inLesson && page === 1 && lessonMode === "board" && <BowlBuilder
      dish={selectedTraining} round={(firstGrade?.count ?? 0) + 1} stage={cookingStep} go={setCookingStep}
      value={board} change={setBoard} submit={submitTraining} />}
    {inLesson && page >= 2 && guidedLesson && firstGrade && latestTrainingAttempt && lessonResult && <ExhibitLesson
      dish={selectedTraining} master={masters[selectedTraining.master].name}
      portrait={<MasterPortrait id={selectedTraining.master} small />}
      result={lessonResult} photo={latestTrainingAttempt.image} xp={xp}
      first={firstGrade} unlocked={unlockedLevel} retry={lessonMode === "photo" ? () => move(1) : retryBowl}
      next={() => move(4)} chooseAnother={continueTraining} practice={() => {
        setLessonMode("manual");
        setDemoDraft({ ...emptyTrainingDraft, challengeId: selectedTraining.id,
          check: { ...emptyCheck, soup: selectedTraining.soup, main: true, garnish: true }, photo: selectedTraining.image });
        move(1);
      }} />}
    {!guidedLesson && page === 1 && TrainingDetail()}
    {!guidedLesson && page === 2 && TrainingSubmit()}
    {!guidedLesson && page === 3 && TrainingResult()}
    {page === 4 && (!startingBowl ? BestSources(true) : <TrialPlan
      base={starter} ownPhoto={ownPhoto} lessons={practicedLessons}
      name={title => setStartingBowl({ ...startingBowl, cup: { ...starter, title } })}
      tryIdea={idea => openSupremeEditor(true, idea)}
      decide={() => { setStartingBowl({...startingBowl, trials:[]}); chooseDemoCup(starter); }}
      reselect={() => {setBestMode("sources");setStartingBowl(null);}}
    />)}
    {page === 5 && SupremeEditor({ prototype: true })}
    {page === 6 && SupremeCompare(starter)}
    {page === 7 && chosenCup && <SignatureBowl
      cup={chosenCup} caption={caption} count={trials.length + 1} reasons={reasonsFor(starter, chosenCup)}
      edit={patch => setChosenCup({ ...chosenCup, ...patch })}
      confirm={confirmDemoCup} revise={() => { if (!trials.length) { setStartingBowl(null); setBestMode("sources"); move(4); } else move(6); }}
    />}
    {page === 8 && <main className="signature-share">
      <h1>「私の一杯」を家族に届けよう</h1>
      <article>
        <figure><img src={finalCup.image} alt={finalCup.title} /><figcaption>{caption}</figcaption></figure>
        <div><strong>{finalCup.title}</strong><p>{personalTouch}</p>
          <SignatureRecipe cup={finalCup} label="共有するレシピを見る" />
        </div>
      </article>
      {!keptLesson && <label>
        <input type="checkbox" checked={includeLesson} onChange={e => setIncludeLesson(e.target.checked)} />
        <img src={bowls[0].image} alt="" />
        <span>修行の一杯も一緒に載せる<small>{bowls[0].name}</small></span>
      </label>}
      <p className="photo-note">デモのため、実際の家族には送信しません。</p>
      <ActionTip reveal>一杯とこだわりを共有しよう</ActionTip>
      <button className="primary-button" onClick={() => {
        const selected = includeLesson && !keptLesson ? shareChoices : [bowls[1]];
        setShared(selected.map(bowl => bowl.id));
        setReceipt({ demo: true, cups: selected.map(bowl => ({ title: bowl.name, image: bowl.image })) });
      }}>{includeLesson && !keptLesson ? "2杯を家族に共有する" : "家族に共有する"}</button>
    </main>}
    {page === 9 && FamilyHome()}
    {page === 10 && FamilyDetail(demoPost)}
    {page === 11 && <main className="demo-recap">
      <div className="recap-name">
        <h1>麺日和</h1>
        <p>いつもの昼食が、新しい趣味に。</p>
      </div>
      <ol className="tour-recap" aria-label="今回の体験">
        {daily?.saved && <li><img src={daily.image} alt="" /><div><small>昼の一杯を記録</small><strong>{daily.title}</strong>
          {daily.memo && <p>{daily.memo}</p>}</div></li>}
        <li><img src={bowls[0].image} alt="" /><div>
          <small>{practicedLessons.length > 1 ? practicedLessons.length + "つのお題で修行" : "師匠に学ぶ"}</small>
          <strong>{selectedTraining.shortTitle}</strong>
          <p>{lessonScore}</p>
        </div></li>
        <li><img src={finalCup.image} alt="" /><div><small>{trials.length ? trials.length + 1 + "杯から選んだ「私の一杯」" : "今の一番「私の一杯」"}</small><strong>{finalCup.title}</strong>
          <p>{personalTouch}</p></div></li>
        <li><ChapterIcon stage="exhibitShare" /><div>
          <small>親子で感想を交わす{sharedCount > 0 && " ・ " + sharedCount + "杯を共有"}</small>
          {lastReply ? <p>{personName(lastReply.author)}（返信例）「{lastReply.text}」</p>
            : <strong>{marks.length ? "スタンプを" + marks.length + "個送信" : "感想を" + demoChatCount + "件送信"}</strong>}
        </div></li>
      </ol>
      <p className="recap-message">一杯の写真から、親子の会話へ。</p>
      <div className="recap-actions">
        <p className="photo-note">デモの記録は残りません。普段の記録はホームへ。</p>
        <button className="primary-button recap-home" onClick={openSolo}>ホームを開く</button>
        <button className="museum-end" onClick={() => setScreen("title")}>タイトルに戻る</button>
      </div>
    </main>}
    </div>
  </GuideContext.Provider>;

  const Purpose = () => <main className="app-purpose" aria-labelledby="purpose-heading">
    <div className="purpose-copy">
      <small>麺日和とは</small>
      <h1 id="purpose-heading">お昼の一杯から、<br />親子の会話が始まる。</h1>
    </div>
    <figure className="purpose-story">
      <img src="images/yofukashi-tamago.png" alt="ふんわりと溶き卵をのせた、ねぎ入りのラーメン" />
      <figcaption aria-label="家族との会話の例">
        <span>卵、ふわふわにできたよ！</span>
        <span>どうやって作ったの？</span>
      </figcaption>
    </figure>
    <p><strong>作ったラーメンを写真で記録。</strong>
      工夫を重ねるうちに、料理が趣味に。<br />写真を送れば、子どもと話すきっかけに。
    </p>
    <div className="tour-actions">
      <button className="primary-button" onClick={() => setScreen("overview")}>4つの機能を見る <span aria-hidden="true">→</span></button>
      <button className="museum-end" onClick={() => setScreen("title")}>タイトルに戻る</button>
    </div>
  </main>;

  const Overview = () => <main className="tour-overview">
    <header>
      <small>チュートリアル</small>
      <h1>麺日和でできること</h1>
      <p>親の立場で体験してみましょう。</p>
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
      <GuideSwitch enabled={showTips} toggle={toggleTips} />
      <p>{showTips ? "指のマークが次に押す場所を教えます。" : "各章の「案内」でいつでも戻せます。"}</p>
    </div>
    <div className="tour-actions">
      <button className="primary-button" onClick={() => move(-1)}>第一章をはじめる <span aria-hidden="true">→</span></button>
      <button className="museum-end" onClick={() => setScreen("purpose")}>アプリの紹介に戻る</button>
    </div>
  </main>;

  const Title = () => <main className="cover">
    <div className="cover-art"><img src="images/sudachi-ramen.png" alt="" /><span aria-hidden="true"><i/><i/><i/></span></div>
    <div><h1>麺日和</h1><small>めんびより</small>
      <p><strong>50代から、ラーメン作りを趣味に。</strong></p>
    </div>
    <div className="museum-entry"><button className="primary-button" onClick={() => { setShowTips(true); setDaily(null); setLessonMode("photo"); setFirstGrade(undefined); setDemoDraft(emptyTrainingDraft); setDemoLevel("初級"); setDemoAttempts([]); setChosenCup(null); setDemoMessages({}); setDemoPostId(""); setMarks([]); setShared([]); setScreen("purpose"); }}>デモを始める <span aria-hidden="true">→</span></button><button className="museum-end" onClick={openSolo}>ホームを開く（通常モード）</button></div>
  </main>;

  const SoloHome = () => {
    const photos = quickRamens.filter(item => item.image);
    const gallery = photos.length ? photos : trainingChallenges.slice(0, 5);
    return <main className="welcome home-board">
      <header>
        <button className="brand" aria-label="タイトルへ戻る" onClick={() => setScreen("title")}><strong>麺日和</strong></button>
        <button onClick={startTutorial}>？ 使い方</button>
      </header>
      <button className="start-record" ref={node => { tutorialTargets.current[0] = node; }}
        onClick={() => { setFromAlbum(false); setQuickDraft(emptyQuickRamen); setScreen("quickCreate"); }}>
        <Icon name="camera" size={26} /> 今日の一杯を記録する <b>＋</b>
      </button>
      <div className="training-row">
        <button className="master-link" ref={node => { tutorialTargets.current[2] = node; }} onClick={() => setScreen("training")}>
          <MasterPortrait id="gen" small /><strong>師匠との修行 ›</strong>
        </button>
        <section className="home-rank">
          <div><strong>Lv.{rankIndex+1} {ranks[rankIndex]}</strong><span>{xp} XP</span></div>
          <progress value={rankProgress} max={100} aria-label="修行の経験値" />
          <div>{levels.map(({name},i) => <button key={name} onClick={() => {setOrdinaryLevel(name);setScreen("training");}}>
            <img alt="" src={trainingChallenges.find(d=>d.difficulty===name)?.image} />
            {name}{i > rankIndex && <small> 🔒</small>}
          </button>)}</div>
        </section>
      </div>
      <button className="home-best" ref={node => { tutorialTargets.current[3] = node; }} onClick={() => setScreen("supreme")}>
        {currentSupreme?.image && <img src={currentSupreme.image} alt="" />}
        <strong>私の一杯</strong>
        <span><small>今の私にとって、一番の味</small>{currentSupreme?.title || "一番を選ぶ"} ›</span>
      </button>
      <div className="album-row">
        <button className="home-album" ref={node => { tutorialTargets.current[1] = node; }} onClick={() => setScreen("quickAlbum")}>
          <Icon name="book" size={22} /><strong>アルバム ›</strong><small>{quickRamens.length}杯の記録</small>
        </button>
        <button className="album-window" onClick={() => setScreen("quickAlbum")} aria-label="写真からアルバムを開く">
          <span className="album-film" data-moving={gallery.length>1}>{(gallery.length === 1 ? [0] : [0,1]).map(n=><span key={n} aria-hidden="true">{gallery.map(item=><img key={item.id} src={item.image} alt={item.title} />)}</span>)}</span>
          {!photos.length && <small>見本</small>}
        </button>
      </div>
      <button className="home-family" ref={node => { tutorialTargets.current[4] = node; }} onClick={() => setScreen("family")}><Icon name="family" size={22}/>みんなに共有 ›</button>
    </main>;
  };

  const TutorialTour = () => {
    const steps = [
      { title: "今日の一杯を記録する", copy: <span>写真を撮るか端末から選び、名前を付けて保存します。写真も残すときは保存欄にチェックを入れます。</span> },
      { title: "アルバムを見る", copy: <span>日々の一杯が新しい順に並びます。記録を押すと名前やメモ、写真を編集できます。</span> },
      { title: "師匠との修行", copy: <span>お題の最高点で経験値をためよう。{thresholds[1]} XPで中級、{thresholds[2]} XPで上級に挑戦できます。</span> },
      { title: "私の一杯", copy: <span>日々の記録、修行、新作から今の一番を選べます。こだわりを家族と共有できます。</span> },
      { title: "みんなに共有", copy: <span>このブラウザー内で投稿やチャットを試せます。別の端末には届きません。</span> },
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

  const registerBest = (cup: SupremeCup) => {
    setScreen("supreme");
    setEditingBest(true);
    setNormalBest({ ...cup, commitment: "" });
    setBestMode("confirm");
  };
  const albumCandidate = (r: QuickRamen) => ({...emptySupremeCup,title:r.title,image:r.image,albumId:r.id});
  const BestSources = (demo: boolean) => {
    const select = (source: BowlSource, cup: SupremeCup) => {
      if (demo) startBowl(source, cup);
      else registerBest(cup);
    };
    if (bestMode === "mix") return <main className="bowl-picker">
      <MixBowl mix={mix} change={setMix} start={recipe => select("mix", { ...emptySupremeCup, ...recipe, sketch:true })}/>
      <button className="pick-lesson" onClick={()=>setBestMode("sources")}>記録や修行から選ぶ</button>
    </main>;
    const pick = (label: string, source: BowlSource, cup: SupremeCup, key: string) =>
      <button key={key} className={source === "lesson" ? "lesson-choice" : "record-choice"} onClick={()=>select(source,cup)}>
        {cup.image && <img src={cup.image} alt="" />}<span><small>{label}</small>{cup.title} ›</span>
      </button>;
    return <main className="best-options">
      <h1>今のあなたの一番は？</h1>
      {demo && daily?.saved && pick("日々の記録から",daily.sample ? "menu" : "photo",{ ...emptySupremeCup,...daily.sample,
        id:daily.sample?.id ?? "daily-photo",image:daily.image,title:daily.title },"lunch")}
      {demo && pick("師匠との修行から","lesson",lessonCup,"lesson")}
      {!demo && <>
        <details><summary>アルバムから選ぶ（{quickRamens.length}杯）</summary>
          {quickRamens.map(r=>pick(r.date,"photo",albumCandidate(r),r.id))}
          {!quickRamens.length && <button onClick={()=>{setQuickDraft(emptyQuickRamen);setFromAlbum(false);setScreen("quickCreate");}}>今日の一杯を記録する ›</button>}
        </details>
        <details><summary>師匠との修行から選ぶ（{ordinaryAttempts.length}杯）</summary>
          {ordinaryAttempts.map(a=>{
            const dish=trainingChallenges.find(d=>d.id===a.challengeId);
            return dish && pick(a.date+"　"+a.score+"点","lesson",{...emptySupremeCup,...trainingRecipe(dish,a),image:a.image},a.id);
          })}
        </details>
      </>}
      <button className="new-mix" onClick={()=>setBestMode("mix")}><Icon name="bowl" size={32}/><span><small>スープ・麺・具材を選ぶ</small>新しく作る ›</span></button>
      <button onClick={()=>supremePhotoInput.current?.click()}><Icon name="camera" size={26}/>自分の写真から作る ›</button>
      <input type="file" hidden ref={supremePhotoInput} accept="image/*" aria-label="一杯の写真" onChange={async e=>{
        const file=e.target.files?.[0]; if(!file)return;
        e.target.value="";
        try { const photo=await readPhoto(file); if(supremePhotoInput.current) select("photo",{...emptySupremeCup,id:"personal-photo",image:photo.image}); }
        catch { window.alert("写真を読み込めません。別の写真を選んでください。"); }
      }}/>
    </main>;
  };
  const SupremeScreen = (cup = currentSupreme) => {
    if (editingBest) return <><Header title="私の一杯"/><div className="content best-confirm">
      {bestMode === "confirm" && normalBest ? <>
        {isUploadedImage(normalBest.image) && !normalBest.sketch && !quickRamens.some(r=>r.id===normalBest.albumId && r.photoSaved) &&
          <p className="photo-note">この写真は再読み込みで消えます。写真も残すには、アルバムで保存してから選んでください。</p>}
        <SignatureBowl normal cup={normalBest} caption="今の一番" count={1}
          reasons={reasonsFor(normalBest,normalBest)} edit={patch=>setNormalBest({...normalBest,...patch})}
          revise={()=>setBestMode("sources")} confirm={()=>{
            const next={...normalBest,id:"best-"+Date.now(),generation:Math.max(0,...supremeCups.map(c=>c.generation))+1,
              title:normalBest.title.trim(),reason:normalBest.commitment.trim(),date:new Date().toLocaleDateString("ja-JP")};
            setSupremeCups(list=>[...list,next]);setCurrentSupremeId(next.id);setEditingBest(false);
            setShareUpdatePrompt(familyDishes.some(d=>d.sourceId==="supreme-current"));
          }}/>
      </> : BestSources(false)}
    </div></>;

    if (!cup) return <><Header title="私の一杯"/><div className="content">{BestSources(false)}</div></>;
    const isShared = familyDishes.some((dish) => dish.sourceId === "supreme-current");
    return <><Header title="私の一杯" /><main className="supreme-detail">
      <div className="supreme-hero">
        {cup.image && viewPhoto(cup.image, cup.title)}
        {cup.image ? <img src={cup.image} alt={cup.title} /> : <span className="no-photo">写真なし</span>}
        <div><small>第{cup.generation}代・現在の一杯</small><h1>{cup.title}</h1><span>{cup.date}</span></div>
      </div>
      <div className="content supreme-paper"><button className="primary-button best-action" onClick={()=>{setBestMode("sources");setEditingBest(true);}}>今の一番を選ぶ・新しく作る</button><div className="supreme-heading"><span>私</span><div><small>今の私にとって、一番の味</small><strong>私のレシピ</strong></div><span>杯</span></div>
        <dl className="supreme-composition">{supremeRows.map(([field, label]) => <div key={field}><dt>{label}</dt><dd>{cup[field] || "まだ決めていない"}</dd></div>)}</dl>
        {nextSupremeIdeas.length > 0 && <section className="next-idea-card"><small>次に試したい工夫</small>{nextSupremeIdeas.map((idea) => <strong key={idea}>{idea}</strong>)}</section>}
        {rememberedTips.length > 0 && <p className="remembered-count">修行で覚えている工夫　{rememberedTips.length}件</p>}
        {shareUpdatePrompt && <section className="share-confirm"><strong>家族の看板メニューも更新しますか？</strong><p>私の一杯を更新しても、自動では共有されません。</p><div><button className="primary-button" onClick={shareCurrentSupreme}>看板メニューを更新</button><button className="outline-button" onClick={() => setShareUpdatePrompt(false)}>今は更新しない</button></div></section>}
        <button className="primary-button full-button" onClick={() => openSupremeEditor(true)}>このレシピをもとに試作する</button>
        <div className="supreme-actions"><button onClick={() => openSupremeEditor(false)}>今のレシピを編集</button><button onClick={() => setScreen("supremeHistory")}>過去のレシピを見る</button></div>
        <button className="share-button" onClick={shareCurrentSupreme}>{isShared ? "家族の看板メニューを更新する" : "家族の看板メニューに共有する"}</button>
      </div>
    </main></>;
  };

  const offerChange = inWorkshop && sameRecipe(starter, supremeForm);

  const trialPreview = inWorkshop ? workshopPreview(supremeForm) : supremeForm.image;
  const trialMemo = <details className="recipe-extra">
    <summary>{inWorkshop ? "試作メモ" : "感想・変更した理由を" + (supremePrototype?.reflection?.trim() ? "編集" : "メモ") + "（任意）"}</summary>
    <textarea aria-label="食べた感想・変更した理由" rows={2} value={supremePrototype?.reflection ?? ""}
      onChange={event => setSupremePrototype(current => current ? { ...current, reflection: event.target.value } : current)}
      placeholder={inWorkshop ? "どんな一杯にしたい？" : "例：スープに合う太麺を試したくて"} />
  </details>;
  const SupremeEditor = ({ prototype = false }: { prototype?: boolean }) => <>
    {!inWorkshop && <Header title={prototype ? "新しい一杯を試作" : "私の一杯を編集"} />}
    <main className="content supreme-editor">
      <ActionTip when={!supremeForm.title.trim()}>一杯の名前を入力しよう</ActionTip>
      <div className="recipe-heading">
        {supremeForm.image ? <div className="recipe-thumb">
          {viewPhoto(trialPreview, "登録するラーメン")}
          <img src={trialPreview} alt="登録するラーメン" />
        </div> : <button className="recipe-thumb" aria-label="完成写真を選ぶ" onClick={() => supremePhotoInput.current?.click()}>
          <Icon name="camera" size={26} />写真を選ぶ
        </button>}
        <label className="field-label">ラーメンの名前 <span className="required-mark">必須</span>
          <input value={supremeForm.title} onChange={event => setSupremeForm(current => ({ ...current, title: event.target.value }))}
            placeholder={inWorkshop ? "好きな名前を入力" : "例：休日のたまごラーメン"} />
        </label>
      </div>
      <input ref={supremePhotoInput} className="hidden-input" type="file" accept="image/*" onChange={chooseSupremeFile} />
      <details className="recipe-extra" open={!supremeForm.image}>
        <summary>{inWorkshop && trialPreview !== supremeForm.image ? "試作イメージを変更"
          : inWorkshop && fromLesson && supremeForm.image === starter.image ? "修行の写真を変更"
          : supremeForm.image ? "写真を変更する" : "写真を選択してください"}</summary>
        <button className="outline-button" onClick={() => supremePhotoInput.current?.click()}><Icon name="camera" size={21} />端末から選ぶ</button>
        <section className="exhibition-photos">
          <small>{inWorkshop ? "元の写真に戻す" : "見本の写真を使う"}</small>
          <div>{(inWorkshop ? [starter.image] : ["images/sudachi-ramen.png", "images/negi-yoseru.png", "images/yofukashi-tamago.png"]).map((image, index) =>
            <button className={supremeForm.image === image ? "selected" : ""} key={image} aria-pressed={supremeForm.image === image}
              onClick={event => {
                event.currentTarget.closest("details")?.removeAttribute("open");
                setSupremeForm(current => ({ ...current, albumId:undefined, sketch:false, image }));
              }}><img src={image} alt={inWorkshop ? starter.title : ["すだち塩", "ねぎ醤油", "たまご"][index]} /></button>)}</div>
        </section>
      </details>
      {inWorkshop && trialMemo}
      <RecipeFields recipe={supremeForm} ideas={inWorkshop ? (trialIdea ? [trialIdea, ...trialIdeas(starter)] : trialIdeas(starter)) : []} initialField={inWorkshop ? trialIdea?.field : undefined} suggestChange={offerChange && showTips} original={inWorkshop ? starter : currentSupreme ?? emptySupremeCup} prototype={prototype}
        edit={(field, value) => setSupremeForm(current => inWorkshop ? editTrial(starter, current, field, value) : { ...current, [field]: value })} />
      {prototype && !inWorkshop && trialMemo}
      <ActionTip when={!offerChange && !!supremeForm.title.trim() && !!supremeForm.image} reveal>工夫の違いを比べよう</ActionTip>
      <button className="primary-button full-button" disabled={!supremeForm.title.trim() || !supremeForm.image || offerChange}
        onClick={prototype ? saveSupremePrototype : saveSupremeProfile}>
        {!supremeForm.title.trim() ? "名前を入力してください" : !supremeForm.image ? "写真を選んでください" : inWorkshop ? offerChange ? "材料か仕上げを変えてください" : "試作を比べる" : prototype ? "登録して比べる" : "保存する"}
      </button>
    </main>
  </>;

  const SupremeCompare = (baseCup = currentSupreme) => {
    if (!baseCup || !supremePrototype) return null;
    if (inWorkshop) {
      const candidates = [baseCup, ...trials];
      const currentIndex = candidates.indexOf(supremePrototype);
      const compared = candidates[compareIndex] ?? baseCup;
      const changes = supremeRows.filter(([field]) => field !== "commitment" && compared[field] !== supremePrototype[field]);
      const left = { ...compared, image: workshopPreview(compared) };
      const right = { ...supremePrototype, image: workshopPreview(supremePrototype) };
      const samePhoto = left.image === right.image;
      const label = (index: number) => index === 0 ? baseLabel : "試作 " + index;
      return <main className="tour-compare">
        <h1>自分の理想に近いのは？</h1>
        {trials.length > 1 && <label className="compare-choice">比べる相手
          <select value={compareIndex} onChange={event => setCompareIndex(Number(event.target.value))}>
            {candidates.map((cup, i) => i !== currentIndex && <option key={i} value={i}>{label(i)}　{cup.title}</option>)}
          </select>
        </label>}
        {samePhoto && <figure className="workshop-source">
          {viewPhoto(left.image, left.title)}
          <img src={left.image} alt={left.title} />
          <figcaption>{mixed && left.image === starter.image ? "材料のイメージ" : left.image === starter.image ? "土台の写真" : "共通の写真"} ・ レシピの違いを比較</figcaption>
        </figure>}
        <ActionTip>こだわりに合う方を選ぼう</ActionTip>
        <div className="tour-pair">
          {[left, right].map((cup, index) => {
            const name = label(index ? currentIndex : compareIndex);
            return <article key={name}>
              {!samePhoto && viewPhoto(cup.image, cup.title)}
              <button type="button" aria-label={name + "を選ぶ　" + cup.title} onClick={() => chooseDemoCup(cup)}>
                {!samePhoto && <img src={cup.image} alt="" />}
                <strong>{name}</strong>
                {left.title !== right.title && <span className="workshop-title">{cup.title}</span>}
                {changes.map(([field, title]) => <span key={field}><small>{title}</small>{cup[field] || "未設定"}</span>)}
                <b>この味を選ぶ</b>
              </button>
            </article>;
          })}
        </div>
        {right.reflection && <blockquote className="prototype-reflection">「{right.reflection}」</blockquote>}
        <button className="outline-button full-button" onClick={() => {
          setSupremeForm(supremePrototype);
          move(5);
        }}>さらに試作を重ねる</button>
        {(right.image !== supremePrototype.image || left.image !== compared.image) &&
          <p className="photo-note">{mixed ? "イラストは主な材料のイメージです。" : "試作の写真は仕上がりのイメージです。"}</p>}
      </main>;
    }
    const changes = supremeRows.filter(([field]) => baseCup[field] !== supremePrototype[field]);
    return <>{!inWorkshop && <Header title="二杯を食べ比べる" />}<main className="content supreme-compare"><div className="page-intro"><h1>残したいのは、どちらの一杯？</h1></div><div className="supreme-compare-photos"><figure className="photo-figure">{baseCup.image && viewPhoto(baseCup.image, baseCup.title)}{baseCup.image ? <img src={baseCup.image} alt={baseCup.title} /> : <span className="no-photo">写真なし</span>}<figcaption><small>現在の私の一杯</small><strong>{baseCup.title}</strong></figcaption></figure><figure className="photo-figure">{supremePrototype.image && viewPhoto(supremePrototype.image, supremePrototype.title)}{supremePrototype.image ? <img src={supremePrototype.image} alt={supremePrototype.title} /> : <span className="no-photo">写真なし</span>}<figcaption><small>今回の試作品</small><strong>{supremePrototype.title}</strong></figcaption></figure></div><section className="change-list"><h2>変更したところ</h2>{changes.length ? changes.map(([field, label]) => <div key={field}><span>{label}</span><p><del>{baseCup[field] || "なし"}</del><b>→</b><strong>{supremePrototype[field] || "なし"}</strong></p></div>) : <p>構成はそのまま。写真や食べた印象を比べて決められます。</p>}</section>{supremePrototype.reflection && <blockquote className="prototype-reflection">「{supremePrototype.reflection}」</blockquote>}<div className="comparison-actions"><button className="primary-button" onClick={promoteSupremePrototype}>新しい私の一杯にする</button><button className="outline-button" onClick={() => { setSupremeForm(supremePrototype); setScreen("supremePrototype"); }}>もう少し改良してみる</button><button className="outline-button" onClick={() => setScreen("supreme")}>今までの私の一杯を残す</button></div><p className="fineprint">どの選択でも、今回の試作記録は歴史に残ります。</p></main></>;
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

  const QuickCreate = () => <>
    <Header title={quickDraft.id ? "一杯の記録を編集" : quickDraft.shared ? "一杯を投稿" : "今日の一杯を記録"} />
    <AlbumEntry entry={quickDraft} save={saveQuickRamen} />
  </>;

  const [savedQuickId, setSavedQuickId] = useState("");
  const savedQuick = quickRamens.find(item => item.id === savedQuickId);
  useEffect(() => {
    if (screen !== "quickAlbum" && screen !== "quickCreate") setSavedQuickId("");
  }, [screen]);

  const QuickAlbum = () => <><Header title="ラーメンアルバム" /><main className="content quick-album">
    {photoWarning && <p role="alert">保存した写真の一部を読み込めません。名前とメモは引き続き確認できます。</p>}
    {savedQuick && <section className="record-next" aria-label="記録完了">
      <strong role="status">「{savedQuick.title}」を保存しました</strong>
      {isUploadedImage(savedQuick.image) && <span>{savedQuick.photoSaved ? "写真もこのブラウザーに保存しました。" : "写真は再読み込みで消えます。記録の編集で保存を選べます。"}</span>}
      <button className="outline-button" onClick={()=>registerBest(albumCandidate(savedQuick))}>「私の一杯」に選ぶ</button>
      {savedQuick.shared ? <span role="status">共有済み（この端末のみ）</span> :
        <button className="primary-button" onClick={() => publishQuick(savedQuick, false)}>みんなに共有（この端末のみ）</button>}
    </section>}<button className="primary-button full-button" onClick={() => { setFromAlbum(true); setQuickDraft(emptyQuickRamen); setScreen("quickCreate"); }}><Icon name="camera" />新しい一杯を記録する</button>{quickRamens.length ? <div className="quick-album-grid">{quickRamens.map((item) => <button key={item.id} onClick={() => { setFromAlbum(true); setQuickDraft(item); setScreen("quickCreate"); }}>{item.image ? <img src={item.image} alt={item.title} /> : <span className="no-photo">写真なし</span>}<div><small>{item.date}{item.shared ? " ・ 家族に共有済み" : ""}</small><strong>{item.title}</strong>{item.note && <p>{item.note}</p>}<span>見る・編集 ›</span></div></button>)}</div> : <div className="empty-note"><Icon name="bowl" size={34} /><strong>最初の一杯を残そう</strong><p>写真と名前があれば始められます。</p>
      <button className="album-sample" onClick={() => {
        setFromAlbum(true);
        setQuickDraft({ ...emptyQuickRamen, image: "images/yofukashi-tamago.png" });
        setScreen("quickCreate");
      }}>見本の写真で試す <span aria-hidden="true">→</span></button></div>}</main></>;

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
    const levelIndex = levels.findIndex(level => level.name === difficulty);
    const locked = levelIndex > rankIndex;
    const remaining = thresholds[levelIndex] - xp;
    const choices = trainingChallenges.filter(item => item.difficulty === difficulty);
    const next = levels[rankIndex + 1]?.name ?? ranks[rankIndex + 1];
    return <>
      {!inLesson && <Header title="師匠との修行" />}
      <main className="content training-home">
        <div className="practice-status">
          <button className="practice-rank" aria-haspopup="dialog" aria-label={`ランクの仕組み、現在${ranks[rankIndex]}、${xp} XP`} onClick={openHelp}>
            <strong>{ranks[rankIndex]}</strong>
            <span>
              <span>{xp} XP　{next ? `${next}まで${nextRankAt - xp} XP` : "最高ランク"}</span>
              <span className="practice-meter"><i style={{ width: rankProgress + "%" }} /></span>
            </span>
            <span className="practice-info" aria-hidden="true">?</span>
          </button>
          {!inLesson && <button className="practice-history" onClick={() => setScreen("trainingRecords")}><Icon name="book" size={18}/>履歴</button>}
        </div>
        <ActionTip when={locked}>鍵のない級に戻ろう</ActionTip>
        <div className="level-picker" role="group" aria-label="難易度">
          {levels.map(({name, skill}, index) => (
            <button key={name} aria-pressed={difficulty === name} onClick={() => setDifficulty(name)}>
              <strong>{name}{index > rankIndex && <><Icon name="lock" size={15}/><span className="sr-only">未解放</span></>}</strong>
              <span>{skill}</span>
            </button>
          ))}
        </div>
        {inLesson && showTips && !locked ? <ActionTip>挑戦するお題をタップ</ActionTip> :
          <h1 className="practice-prompt" aria-live="polite">
            {locked ? <><Icon name="lock" size={17}/>{difficulty}の解放まであと{remaining} XP</> :
              <>{inLesson ? "お題を選ぶ" : levels[levelIndex].task}<span>{difficulty}・全{choices.length}題</span></>}
          </h1>}
        <div className="practice-grid" data-locked={locked}>
          {choices.map(challenge => {
            const attempts = trainingAttempts.filter(item => item.challengeId === challenge.id);
            const scores = attempts.filter(item => item.assessment || item.photoReview).map(item => item.score);
            const best = scores.length ? Math.max(...scores) : null;
            return <button key={challenge.id}
              aria-label={`${challenge.title}、${masters[challenge.master].name}${locked ? "、解放条件を見る" : best !== null ? "、最高参考点" + best + "点" : ""}`}
              aria-haspopup={locked ? "dialog" : undefined}
              onClick={() => startTraining(challenge)}>
              <span className="practice-photo">
                <img src={challenge.image} alt="" />
                <MasterPortrait id={challenge.master} small />
                {best !== null && <small>最高 {best}点</small>}
              </span>
              <span className="practice-name">{challenge.shortTitle}<Icon name={locked ? "lock" : "back"} size={16}/></span>
            </button>;
          })}
        </div>
      </main>
    </>;
  };

  const TrainingDetail = () => <>
    {!inLesson && <Header title="修行のお題" />}
    <main className="training-detail">
      <div className="training-hero">
        {viewPhoto(selectedTraining.image, selectedTraining.title)}
        <img src={selectedTraining.image} alt={selectedTraining.title + "の完成見本"} />
        <span>{selectedTraining.difficulty} ・ {selectedTraining.steps.length}工程 ・ XP ×{factors[selectedTraining.difficulty]}</span>
        <div><h1>{selectedTraining.title}</h1></div>
      </div>
      <div className="content training-detail-body">
        <section className="master-speech">
          <MasterPortrait id={selectedTraining.master} small />
          <div><small>{masters[selectedTraining.master].name}からの依頼</small><p>{selectedTraining.message}</p></div>
        </section>
        <section className="training-focus">
          <div>{selectedTraining.ingredients.map(item => <span key={item}>{item}</span>)}</div>
          <ol>{selectedTraining.steps.map((step, index) => <li key={step}><b>{index + 1}</b>{step}</li>)}</ol>
        </section>
        <p className="taste-preview"><strong>食べ比べ</strong>　{selectedTraining.tasting.action}</p>
        <button className="outline-button hint-button" aria-haspopup="dialog" onClick={() => {
          setTrainingDraft(current => ({ ...current, hintCount: Math.max(1, current.hintCount) }));
          hintRef.current?.showModal();
        }}><Icon name="sparkle" size={19}/>師匠のヒントを見る</button>
        <dialog className="context-sheet" ref={hintRef} aria-labelledby="hints-title" onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}>
          <article>
            <h2 id="hints-title">{masters[selectedTraining.master].name}のヒント</h2>
            <p>全部見ても減点はありません。</p>
            <div aria-live="polite" className="practice-hints">
              {selectedTraining.hints.slice(0, trainingDraft.hintCount).map((hint, index) => <p key={hint}><b>{index + 1}</b>{hint}</p>)}
            </div>
            {trainingDraft.hintCount < selectedTraining.hints.length &&
              <button className="outline-button" onClick={() => setTrainingDraft(current => ({ ...current, hintCount: current.hintCount + 1 }))}>次のヒントを見る</button>}
            <button className="primary-button" onClick={() => hintRef.current?.close()}>お題に戻る</button>
          </article>
        </dialog>
        <ActionTip>お手本で自己チェックを試そう</ActionTip>
        <button className="primary-button full-button" onClick={() => inLesson ? move(2) : setScreen("trainingSubmit")}>
          {inLesson ? "見本の写真で提出に進む →" : "写真と食材を記録する →"}
        </button>
      </div>
    </main>
  </>;

  const trainingPhotoOptions = () => <>
    <div className="practice-camera">
      <button className="outline-button" onClick={() => trainingCameraInput.current?.click()}><Icon name="camera" size={20}/>撮影する</button>
      <button className="outline-button" onClick={() => trainingAlbumInput.current?.click()}>アルバムから選ぶ</button>
    </div>
    <section className="exhibition-photos">
      <small>見本の写真でも試せます</small>
      <div>{[...new Set([selectedTraining.image, ...trainingChallenges.slice(0, 3).map(item => item.image)])].map((image, index) =>
        <button className={trainingDraft.photo === image ? "selected" : ""} key={image} aria-pressed={trainingDraft.photo === image}
          onClick={() => setTrainingDraft(current => ({ ...current, photo: image }))}>
          <img src={image} alt={index === 0 ? "お題と同じ写真" : "提出用の写真 " + (index + 1)} />
        </button>)}</div>
    </section>
  </>;
  const TrainingSubmit = () => (
    <>
      {!inLesson && <Header title={reviewing ? "仕上げと食べ比べ" : "写真と具材"} />}
      <main className="content training-submit">
        <div className="submit-stage"><span>{reviewing ? "2 / 2" : "1 / 2"}</span><strong>{selectedTraining.shortTitle}</strong>
          {reviewing && <button onClick={() => setReviewing(false)}>具材を直す</button>}
        </div>
        {!reviewing ? <>
          {!inLesson && <p className="practice-caption">写真を選び、食材を確認しましょう。</p>}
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
          <RecipeCheck dish={selectedTraining} value={trainingDraft.check} change={changeCheck} />
          <div className="practice-extras">
            <details className="score-help">
              <summary>追加の具材・工夫・感想（任意）</summary>
              <label className="field-label">その他の具材<input value={trainingDraft.ingredients} onChange={event => setTrainingDraft(current => ({ ...current, ingredients: event.target.value }))} placeholder="例：メンマ、味玉" /></label>
              {inLesson && <button className="hint-fill" onClick={() => setDemoDraft(current => ({
                ...current, effort: [current.effort, selectedTraining.focus].filter(Boolean).join("、")
              }))} disabled={trainingDraft.effort.includes(selectedTraining.focus)}>＋ 見本の工夫を入力</button>}
              <label className="field-label">工夫したこと<textarea rows={2} value={trainingDraft.effort} onChange={event => setTrainingDraft(current => ({ ...current, effort: event.target.value }))} placeholder={selectedTraining.hints[0]} /></label>
              <label className="field-label">感想<textarea rows={2} value={trainingDraft.impression} onChange={event => setTrainingDraft(current => ({ ...current, impression: event.target.value }))} placeholder="例：次はねぎを増やしたい" /></label>
            </details>
          </div>
          <ActionTip when={!!trainingDraft.photo && !!trainingDraft.check.soup}>材料が決まったら次へ</ActionTip>
          <button className="primary-button full-button" disabled={!trainingDraft.photo || !trainingDraft.check.soup} onClick={() => setReviewing(true)}>
            {!trainingDraft.photo ? "写真を選んでください" : !trainingDraft.check.soup ? "スープを選んでください" : "仕上げと食べ比べへ →"}
          </button>
        </> : <>
          <TasteCheck dish={selectedTraining} value={trainingDraft.check} change={changeCheck} />
          {inLesson && trainingDraft.check.main && !trainingDraft.check.before &&
            <button className="hint-fill" onClick={() => changeCheck({
              before: selectedTraining.tasting.options[0], after: selectedTraining.tasting.options[1],
            })}>見本の回答で食べ比べを試す</button>}
          <ScoreGuide dish={selectedTraining} />
          <p className="practice-disclaimer">自己チェック式です。写真は解析しません。</p>
          <ActionTip>選んだ内容で採点してみよう</ActionTip>
          <button className="primary-button full-button" onClick={() => submitTraining()}>提出して参考点を見る</button>
        </>}
      </main>
    </>
  );

  const TrainingResult = () => {
    if (!latestTrainingAttempt?.assessment) return null;
    const result = latestTrainingAttempt.assessment;
    const rankedUp = rankFor(xp - result.xp) < rankIndex;
    const unlocked = rankedUp ? levels[rankIndex]?.name : undefined;
    const chooseAnother = () => {
      if (unlocked) setDifficulty(unlocked);
      if (inLesson) move(0);
      else setScreen("training");
    };
    return (
      <>
        {!inLesson && <Header title="修行の参考点" />}
        <main className="content training-result">
          {rankedUp && <section className="rank-up-banner"><span>昇</span><div><strong>「{ranks[rankIndex]}」に昇格！</strong><p>{unlocked ? unlocked + "のお題を解放" : "全級に挑戦できます"}</p></div></section>}
          <div className="result-photos">
            <figure className="photo-figure">{viewPhoto(selectedTraining.image, "完成見本")}<img src={selectedTraining.image} alt="完成見本" /><figcaption>見本</figcaption></figure>
            <figure className="photo-figure">{viewPhoto(latestTrainingAttempt.image, "提出したラーメン")}<img src={latestTrainingAttempt.image} alt="提出したラーメン" /><figcaption>今回の一杯</figcaption></figure>
          </div>
          <section className="xp-result">
            <div><small>自己チェックの参考点</small><strong>{result.score}<span> / 100点</span></strong></div>
            <div><small>{ranks[rankIndex]} ・ 合計 {xp} XP</small><strong>+{result.xp} XP</strong></div>
          </section>
          <Breakdown result={result} />
          <p className="xp-explain">{result.xp > 0
            ? `自己ベスト ＋${result.score - result.previousBest}点 × ${factors[selectedTraining.difficulty]}倍`
            : "自己ベストを超えた分が経験値になります。"}</p>
          <section className="mentor-review">
            <MasterPortrait id={selectedTraining.master} small />
            <div>
              <strong>{masters[selectedTraining.master].name}のひとこと</strong>
              {result.observation && <p>{result.observation}</p>}
              <p>{result.next}</p>
              {result.tasteTip && <p>{result.tasteTip}</p>}
            </div>
          </section>
          {!inLesson && <>
            <div className="result-actions">
              <button className="primary-button" onClick={() => startTraining(selectedTraining)}>もう一度挑戦</button>
              <button className="outline-button" onClick={chooseAnother}>{unlocked ? unlocked + "のお題へ" : "別のお題を選ぶ"}</button>
              <button className="outline-button" onClick={()=>registerBest({...emptySupremeCup,...trainingRecipe(selectedTraining,latestTrainingAttempt),image:latestTrainingAttempt.image})}>「私の一杯」に選ぶ</button>
              {latestTrainingAttempt.shared ? <p>家族の投稿に共有済みです</p> : <button className="share-button" onClick={shareTraining}>家族の投稿に共有する</button>}
            </div>
          </>}
          <ScoreReasons dish={selectedTraining} result={result} />
          <details className="practice-learn">
            <summary>今回の振り返り</summary>
            <p>{latestTrainingAttempt.ingredients}</p>
            <p>お題のポイント　{latestTrainingAttempt.good}</p>
            {result.check.technique !== undefined && <p>師匠の一問　{result.check.technique === selectedTraining.quiz.answer ? "正解" : "もう一歩"}。{selectedTraining.quiz.hint}</p>}
            {latestTrainingAttempt.effort && <p>工夫　{latestTrainingAttempt.effort}</p>}
            {latestTrainingAttempt.impression && <p>感想　{latestTrainingAttempt.impression}</p>}
            <ScoreGuide dish={selectedTraining} />
          </details>
          {inLesson ? <div className="lesson-finish">
            <ActionTip>学んだ技を自分の一杯に</ActionTip>
            <button className="primary-button full-button" onClick={() => move(4)}>「私の一杯」を選ぶ →</button>
            <button className="museum-end" onClick={chooseAnother}>{unlocked ? unlocked + "のお題へ" : "ほかのお題で修行を続ける"}</button><button className="museum-end" onClick={() => move(2)}>もう一度提出する</button>
          </div> : <details className="practice-learn"><summary>今回の工夫を「私の一杯」に生かす</summary><section className="training-learning"><small>今回覚えた工夫</small><h2>{trainingLearning.tip}</h2><div className="learning-compare"><div><span>現在の私の一杯</span><strong>{trainingLearning.label}：{trainingLearning.current}</strong></div><b>→</b><div><span>今回の修行</span><strong>{trainingLearning.label}：{trainingLearning.trial}</strong></div></div><blockquote>「{trainingLearning.message}」<small>{masters[selectedTraining.master].name}</small></blockquote><p>修行ランクとは別に、取り入れるかどうかは自分の好みで決められます。</p><div className="learning-actions"><button className="primary-button" onClick={() => saveTrainingIdea(true)}>「私の一杯」に工夫をメモする</button><button className="outline-button" onClick={() => saveTrainingIdea(false)}>工夫だけ覚えておく</button><button className="outline-button" onClick={() => setScreen("supreme")}>今の一杯のままでいい</button></div></section></details>}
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
          <p>お題の最高点を更新すると、経験値がたまります。</p>
        </div>
        <section className="record-rank-strip"><strong>{ranks[rankIndex]}</strong><span>{xp} XP</span></section>
        <p className="scoring-note">自己チェックによる参考点です。写真の自動判定は行いません。見本と旧方式の点数は自己ベストに含めません。</p>
        <div className="training-record-list">
          {trainingAttempts.map((attempt, index) => {
            const challenge = trainingChallenges.find(item => item.id === attempt.challengeId);
            const previous = attempt.assessment && trainingAttempts.find((item, pos) => pos > index && item.challengeId === attempt.challengeId && item.assessment);
            return challenge ? (
              <article key={attempt.id}>
                <div className="training-record-photos"><img src={challenge.image} alt="見本" />{attempt.image ? <img src={attempt.image} alt="作った一杯" /> : <span className="no-photo">写真は未保存</span>}</div>
                <div>
                  <small>{attempt.date} ・ {masters[challenge.master].name}</small>
                  <h2>{challenge.title}</h2>
                  <strong className="record-score">{attempt.score}点</strong>
                  {attempt.assessment ? <>
                    <p>＋{attempt.assessment.xp} XP　{attempt.ingredients}</p>
                    {attempt.assessment.observation && <p>{attempt.assessment.observation}</p>}
                    <details className="practice-learn">
                      <summary>内訳とアドバイス</summary>
                      <Breakdown result={attempt.assessment} />
                      <p>{attempt.score < 100 ? attempt.next : attempt.assessment.tasteTip || attempt.next}</p>
                      {attempt.effort && <p>工夫　{attempt.effort}</p>}
                      {attempt.impression && <p>感想　{attempt.impression}</p>}
                    </details>
                  </> : <p>{isSample(attempt) ? "見本の記録" : "旧方式の記録"}{attempt.carryXp ? ` ・ ランク引き継ぎ ${attempt.carryXp} XP` : ""}</p>}
                  {previous && <p>前回 {previous.score}点 → 今回 {attempt.score}点</p>}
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
      <><button className="primary-button photo-main" onClick={() => cameraInput.current?.click()}><Icon name="camera" size={25} /><span><strong>できた一杯を撮る</strong><small>撮った時点で仮保存します</small></span></button><button className="outline-button" onClick={() => albumInput.current?.click()}>アルバムから写真を選ぶ</button><button className="sample-button" onClick={useSample}><Icon name="sparkle" size={17} />サンプル写真で試す</button></>}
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
    return <><Header title="二杯を見比べる" /><main className="content compare-screen"><div className="page-intro"><small>工夫したから、違いが見える</small><h1>どちらが自分の理想に近い？</h1><p>選んだ一杯を「自分の定番」として残します。</p></div><div className="compare-pair">{pair.map((record) => <button className={record.standard ? "selected" : ""} key={record.id} onClick={() => setSoloRecords((current) => current.map((item) => ({ ...item, standard: item.id === record.id })))}><div>{record.image ? <img src={record.image} alt={record.title} /> : <span className="no-photo">写真なし</span>}{record.standard && <span>自分の定番</span>}</div><strong>{record.title}</strong><small>{record.choice}</small></button>)}</div><button className="primary-button full-button" disabled={!soloRecords.some((record) => record.standard)} onClick={() => setScreen("records")}>この一杯を定番に決める</button></main></>;
  };

  const RecordsScreen = () => <><Header title="自分の一杯帳" /><main className="content menu-content"><div className="page-intro"><small>師匠と試した、小さな工夫</small><h1>わたしの一杯</h1><p>名前も写真も、作った日のまま残っています。</p></div><div className="record-list">{soloRecords.map((record) => <button className="record-card" key={record.id} onClick={() => { setSelectedId(record.id); setScreen("review"); }}><div className="record-image"><img src={record.image} alt="" /><span className="mini-seal">{masters[record.master].name.charAt(0)}</span></div><div><small>{record.date} ・ {masters[record.master].name}</small><strong>{record.title}</strong><Meta flavor={record.flavor} category={record.category} />{record.standard && <b>自分の定番</b>}</div><span className="arrow">›</span></button>)}</div></main></>;

  const FamilyHome = () => <>
    {!chapter && <Header title="みんなに共有" family action={<button className="family-header-action" onClick={() => setScreen("group")}><Icon name="user" size={18} />設定</button>} />}
    <main className="content family-community-home">
      {chapter ? <div className="shared-note" role="status">{sharedCount ? "✓ " + sharedCount + "杯を共有しました（デモ）" : "自分の投稿はありません"}</div> : <>
        <div className="guide-line"><span>一杯を押してチャットを開く</span>{helpButton}</div>
        <section className="family-group-summary">
          <div className="family-group-icon"><Icon name="family" size={24} /></div>
          <div><strong>{group.joined ? group.name : "グループ未参加"}</strong><small>体験用・このブラウザー内のみ</small></div>
        </section>
        <details className="family-publish">
          <summary>＋　一杯を投稿</summary>
          <button onClick={() => {
            setFromAlbum(false); setQuickDraft({ ...emptyQuickRamen, shared: true }); setScreen("quickCreate");
          }}><Icon name="camera" />写真から新しく投稿する ›</button>
          {quickRamens.some(item => !item.shared) && <strong>アルバムから選んで投稿</strong>}
          {quickRamens.filter(item => !item.shared).map(item =>
            <button key={item.id} onClick={() => publishQuick(item, true)}>{item.image && <img src={item.image} alt="" />}<span>{item.title}</span><b>投稿する</b></button>)}
        </details>
      </>}
      <div className="family-feed-heading"><h1>みんなの一杯</h1><p>あなたは{personName(person)}さん</p></div>
      <ActionTip>{personName(example.maker) + "さんの一杯に感想を送ろう"}</ActionTip>
      <div className="family-feed">{(chapter ? exhibitPosts : familyDishes).map(dish => {
        const mine = dish.maker === person;
        const messages = (chapter ? demoMessages[dish.id] : dish.messages) ?? [];
        const recent = messages[messages.length - 1];
        const reactions = Object.entries(dish.reactions ?? {}).filter(([, people]) => people.length);
        return <button className="family-feed-card" data-mine={mine} data-built={chapter && (lessonMode === "board" || lessonPhoto?.source === "upload") && dish.id === "exhibit-lesson" || undefined} key={dish.id} onClick={() => {
          if (chapter) { setDemoPostId(dish.id); move(10); }
          else { setSelectedId(dish.id); setScreen("familyDetail"); }
        }}>
          {dish.image ? <img src={dish.image} alt="" /> : <span className="no-photo">写真なし</span>}
          <div className="family-feed-copy">
            <div className="family-post-meta">
              <span>{chapter && dish.id === "exhibit-mine" ? "私の一杯" : mine ? "あなたの投稿" : personName(dish.maker) + "さんの投稿"}</span>
              <time>{dish.registeredAt || dish.date}</time>{dish.kind === "signature" && <b>お気に入り</b>}
            </div>
            <h2>{dish.title}</h2>
            {recent ? <p className="last-chat">{personName(recent.author)}{recent.example && "（返信例）"}「{recent.text}」</p> : dish.note && <p>{dish.note}</p>}
            <div className="family-feed-reactions">
              <span className="family-feed-reaction-summary">
                {reactions.length > 0 && <span>{reactions.slice(0, 3).map(([label]) => stamps.find(stamp => stamp[0] === label)?.[2])} {reactions.reduce((n,[,people]) => n + people.length,0)}</span>}
                {messages.length ? messages.length + "件の会話" : mine ? "家族にひと言" : "感想を送る"}
              </span>
              <b><ChatIcon />チャットを開く ›</b>
            </div>
          </div>
        </button>;
      })}</div>
    </main>
  </>;

  const deletePost = (dish: FamilyDish) => {
    if (chapter || dish.maker !== person || !window.confirm('「' + dish.title + '」の投稿とチャットを削除しますか？ 元の記録は残ります。')) return;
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
  const FamilyDetail = (dish = familyDishes.find(item => item.id === selectedId)) => {
    if (!dish) return null;
    const mine = dish.maker === person;
    const messages = (chapter ? demoMessages[dish.id] : dish.messages) ?? [];
    const stampsReceived = stamps.filter(([label]) => dish.reactions?.[label]?.length);
    return <>
      {!chapter && <Header title="一杯のチャット" family />}
      <main className="content thread-page">
        <section className="thread-post">
          <div className="family-detail-photo">
            {dish.image ? <>{viewPhoto(dish.image, dish.title)}<img src={dish.image} alt={dish.title} /></> : <span className="no-photo">写真なし</span>}
          </div>
          <div>
            <small>{chapter && dish.id === "exhibit-mine" ? "私の一杯 ・ " + caption : <>
              {mine ? "あなたの投稿" : personName(dish.maker) + "さん"} ・ {dish.registeredAt || dish.date}{dish.location && " ・ " + dish.location}
            </>}</small>
            <h1>{dish.title}</h1>
            {dish.note && <p>{dish.note}</p>}
          </div>
        </section>
        {chapter && dish.id === "exhibit-mine" && <SignatureRecipe cup={finalCup} label="この一杯のレシピを見る" />}
        <DishChat key={dish.id + person} person={person} owner={mine} messages={messages}
          guided={!!chapter && showTips && !demoChatCount && !marks.length && !stampOpen}
          send={text => sendChat(dish, text)}
          switchUser={chapter ? undefined : () => { setPerson(otherPerson(person)); setStampMessage(""); }}
          remove={chapter ? undefined : message => removeChat(dish, message)} />
        {!mine ? <details className="stamp-picker" onToggle={event => { if (chapter) setStampOpen(event.currentTarget.open); }}>
          <summary>スタンプで返す <span>{stampsReceived.length ? stampsReceived.map(item => item[2]) : "😋　👏　🍜"}</span></summary>
          {StampTray(dish)}
        </details> : stampsReceived.length > 0 && <div className="ink-paper">{stampsReceived.map(([label,short,icon]) =>
          <div key={label}><span>{icon} {short}</span><small>{dish.reactions?.[label]?.map(personName).join("・")}</small></div>)}</div>}
        {chapter ? <>
          <ActionTip when={!!marks.length || !!demoChatCount} reveal>{demoChatCount ? "会話が弾んだね。まとめへ" : "スタンプを送れたね。まとめへ"}</ActionTip>
          <button className="primary-button full-button" disabled={!marks.length && !demoChatCount} onClick={() => move(11)}>
            {marks.length || demoChatCount ? "まとめへ進む →" : mine ? "ひと言送ると次へ進めます" : "チャットかスタンプを送ろう"}
          </button>
          <button className="outline-button family-back-button" onClick={() => move(9)}>みんなの投稿に戻る</button>
          {mine && <button className="delete-post" onClick={() => {
            if (!window.confirm("「" + dish.title + "」のデモ用の投稿とチャットを削除しますか？")) return;
            if (dish.id === "exhibit-daily") setDaily(entry => entry && { ...entry, shared: false });
            else setShared(items => items.filter(id => "exhibit-" + id !== dish.id));
            setDemoMessages(current => ({ ...current, [dish.id]: [] }));
            move(9);
          }}>投稿を削除</button>}
        </> : <>
          <details className="thread-info">
            <summary>一杯の詳細{dish.kind === "signature" && " ・ お気に入り"}</summary>
            <Meta flavor={dish.flavor} category={dish.category} />
            {dish.score != null && <><p className="solo-score">{dish.sourceId?.startsWith("training:") ? "修行の参考点" : "自己評価"} <strong>{dish.score}点</strong></p>
              {dish.sourceId?.startsWith("training:") && <p className="scoring-note">本人の入力に基づく参考点です。写真や味の自動評価は行いません。</p>}</>}
            {dish.supreme && <section className="family-supreme-composition">
              <small>{personName(dish.maker)}の一杯の構成</small>
              <dl>{supremeRows.slice(0, 7).map(([field, label]) => <div key={field}><dt>{label}</dt><dd>{dish.supreme?.[field] || "未定"}</dd></div>)}</dl>
              <button onClick={() => {
                const idea = personName(dish.maker) + "の一杯から：" + (dish.supreme?.aromaticOil || dish.supreme?.commitment);
                setNextSupremeIdeas(current => current.includes(idea) ? current : [idea, ...current]);
              }}>気になった工夫を、自分の候補に保存する</button>
            </section>}
            <button className="family-favorite-button" onClick={() => toggleSignature(dish.id)}>{dish.kind === "signature" ? "お気に入りから外す" : "家族のお気に入りに登録する"}</button>
          </details>
          <button className="outline-button family-back-button" onClick={() => setScreen("family")}>一覧に戻る</button>
          {mine && <button className="delete-post" onClick={() => deletePost(dish)}>投稿を削除</button>}
        </>}
      </main>
    </>;
  };

  const GroupScreen = () => <><Header title="グループ設定" family /><main className="content family-settings"><div className="page-intro"><small>家族とつながる</small><h1>グループ設定</h1><p>体験用です。コードは照合されず、投稿はグループ間で共通です。</p></div>{group.joined && <section className="settings-card active-group-card"><div className="settings-card-heading"><Icon name="family" size={26} /><div><small>現在のグループ</small><h2>{group.name}</h2><p>参加メンバー　智子・健太</p></div></div><div className="invite-code-row"><div><small>招待コード</small><code>{group.code}</code></div><button onClick={() => { navigator.clipboard?.writeText(group.code); setInviteCopied(true); }}>{inviteCopied ? "コピーしました" : "コードをコピー"}</button></div></section>}<section className="settings-card demo-person-card"><div><small>デモ用の利用者切り替え</small><h2>現在：{personName(person)}</h2><p>家族それぞれの見え方とリアクションを確認できます。</p></div><button onClick={() => { setPerson(person === "tomoko" ? "kenta" : "tomoko"); setInviteCopied(false); }}><Icon name="user" size={19} />{person === "tomoko" ? "健太に切り替える" : "智子に切り替える"}</button></section><section className="settings-card"><h2>新しいグループを作る</h2><p>家族にわかりやすい名前を入力してください。</p><label className="field-label">グループ名<input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="例：山岡家の麺仲間" /></label><button className="primary-button full-button" disabled={!groupName.trim()} onClick={() => { setGroup({ name: groupName.trim(), code: `HIYORI-${String(Date.now()).slice(-4)}`, joined: true }); setGroupName(""); setInviteCopied(false); }}>この名前で作成する</button></section><section className="settings-card"><h2>招待コードで参加する</h2><p>家族から届いたコードを入力してください。</p><label className="field-label">招待コード<input value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} placeholder="HIYORI-0000" /></label><button className="outline-button" disabled={!inviteCode.trim()} onClick={() => { setGroup({ name: "招待された家族の麺仲間", code: inviteCode.trim(), joined: true }); setInviteCode(""); setInviteCopied(false); }}>このグループに参加する</button></section></main></>;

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
  const openCurtain = () => {
    if (opening) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setCue(false); return; }
    setOpening(true);
  };
  const finishOpening = (event: AnimationEvent) => {
    if (event.animationName === "open-noren") { setCue(false); setOpening(false); }
  };
  const cueClass = opening ? "chapter-cue opening" : "chapter-cue";
  const curtain = cue && chapter && (
    <button type="button" className={cueClass} autoFocus onClick={openCurtain} onAnimationEnd={finishOpening}>
      {chapter === "lesson" ? <span className="mentor-lineup">
        {(["gen","hana","maki"] as const).map(id => <span key={id}><MasterPortrait id={id} />{masters[id].name}</span>)}
      </span> : chapter === "exhibitShare" ? <span className="signature-seal">
        <img src={finalCup.image} alt="" />
        <b>私の一杯<br />完成</b>
        <span>{finalCup.title}</span>
      </span> : <ChapterIcon stage={chapter} />}
      <small>{chapters[chapter].number}</small>
      <strong>{chapters[chapter].title}</strong>
      <span className="cue-story">{chapters[chapter].prompt}</span>
      <ChapterSteps stage={chapter} current={0} />
      <span className="cue-next">{chapters[chapter].action}　→</span>
    </button>
  );

  return <div className="app-shell">{curtain}
    {receipt && <ShareComplete receipt={receipt} done={() => {
      setReceipt(null);
      if (receipt.daily) return;
      if (receipt.demo) move(9);
      else if (receipt.postId) {
        if (screen === "quickCreate") setQuickDraft(emptyQuickRamen);
        if (screen === "register") setDraft(emptyDraft);
        setSelectedId(receipt.postId);
        setScreen("familyDetail");
      }
    }} />}
    <dialog className="dish-preview" ref={previewRef} aria-label="ラーメンの写真" onClose={() => setPreview(null)} onClick={e => e.currentTarget.close()}>
      {preview && <img src={preview.src} alt={preview.title} />}
      <button type="button">閉じる ×</button>
    </dialog>
    <dialog className="rank-notice" ref={rankRef} aria-labelledby="rank-title" onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <section>
        <h2 id="rank-title">修行ランクを上げよう</h2>
        <p>{levels[requiredRank].name}のお題は「{ranks[requiredRank]}」になると挑戦できます。</p>
        <p>あと<strong>{thresholds[requiredRank] - xp} XP</strong>。別のお題を試すか、自己ベストを更新しましょう。</p>
        {inLesson && <p>デモのランクは通常モードには引き継がれません。</p>}
        <button className="primary-button full-button" onClick={() => { setDifficulty(levels[rankIndex]?.name ?? "初級"); rankRef.current?.close(); }}>{levels[rankIndex]?.name}のお題を選ぶ</button>
        <button className="museum-end" onClick={() => rankRef.current?.close()}>閉じる</button>
      </section>
    </dialog>
    <div inert={!!cue} className="phone" ref={phoneRef} data-tabs={tabIndex >= 0 ? "true" : undefined} onTouchStart={startSwipe} onTouchMove={trackSwipe} onTouchEnd={trackSwipe} onTouchCancel={endSwipe}
      onClickCapture={event => {
        const control = (event.target as Element).closest("button:enabled,summary");
        if (control?.matches(".primary-button, .chat-send, .chat-suggestions button")) pulse(14);
        else if (control?.matches("summary, .mode-dock button, .builder-steps button, .practice-grid button, [aria-pressed]:not(.topping-tray button)")) pulse();
      }}>

    {saveFailed && !chapter && <p role="alert" className="save-failed">保存できませんでした。再読み込みすると新しい記録やチャットが消えます。</p>}
    {screen === "purpose" && Purpose()}
    {screen === "overview" && Overview()}{chapter && Exhibit(chapter)}{screen === "title" && Title()}{screen === "soloHome" && SoloHome()}{screen === "supreme" && SupremeScreen()}{screen === "supremeEdit" && SupremeEditor({ prototype: false })}{screen === "supremePrototype" && SupremeEditor({ prototype: true })}{screen === "supremeCompare" && SupremeCompare()}{screen === "supremeHistory" && SupremeHistory()}{screen === "goal" && GoalScreen()}{screen === "workshop" && WorkshopScreen()}{screen === "masters" && MastersScreen()}{screen === "task" && TaskScreen()}{screen === "register" && RegisterScreen()}{screen === "complete" && CompleteScreen()}{screen === "review" && ReviewScreen()}{screen === "records" && RecordsScreen()}{screen === "compare" && CompareScreen()}{screen === "quickCreate" && QuickCreate()}{screen === "quickAlbum" && QuickAlbum()}{screen === "training" && TrainingHome()}{screen === "trainingDetail" && TrainingDetail()}{screen === "trainingSubmit" && TrainingSubmit()}{screen === "trainingResult" && TrainingResult()}{screen === "trainingRecords" && TrainingRecords()}{screen === "family" && FamilyHome()}{screen === "familyDetail" && FamilyDetail()}{screen === "group" && GroupScreen()}
    {!chapter && screen !== "title" && screen !== "purpose" && screen !== "overview" && <nav className="mode-dock" aria-label="メインメニュー" style={{ "--tab": activeTab } as CSSProperties}>
      {tabs.map(([label, icon, target], index) =>
        <button key={label} aria-current={index === activeTab ? "location" : undefined} className={index === activeTab ? "active" : ""}
          onClick={() => target === "soloHome" ? openSolo() : setScreen(target)}><Icon name={icon} size={20} />{label}</button>)}
    </nav>}
    {tutorialActive && screen === "soloHome" && TutorialTour()}
    {pendingShare && SharePrompt()}
    {guide && Help()}
  </div></div>;
}
