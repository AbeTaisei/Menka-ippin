export type MasterId = "hana" | "gen" | "maki";

type ChallengeSteps =
  | { difficulty: "初級"; steps: [string] }
  | { difficulty: "中級"; steps: [string, string] }
  | { difficulty: "上級"; steps: [string, string, string] };

export type Difficulty = ChallengeSteps["difficulty"];

export type TrainingChallenge = ChallengeSteps & {
  id: string;
  title: string;
  shortTitle: string;
  image: string;
  master: MasterId;
  ingredients: [string, string, string];
  soup: string;
  plating: string;
  serving: {
    target: "端" | "奥" | "中央";
    second: "別" | "重ねる" | "中央" | "手前";
    alternatives: string[];
  };
  coaching: string;
  quiz: { question: string; options: [string, string]; answer: number; hint: string };
  tasting: {
    action: string;
    question: string;
    options: [string, string, string];
    tips: [string, string, string];
  };
  focus: string;
  message: string;
  hints: [string, string, string];
};

export const trainingChallenges: TrainingChallenge[] = [
  // 初級は用意した具材で盛り付けを一つ試す。
  {
    coaching: "輪切りの縁を見せると、緑がスープに映えるよ。",
    quiz: { question: "すだちの香りの変化を比べるには？", options: ["一口飲んでから一枚絞る", "飲む前に全部絞る"], answer: 0, hint: "少しずつ絞れば、塩味と酸味の釣り合いを探せるよ。" },
    serving: { target: "端", second: "別", alternatives: ["すだちを一か所に積み上げる"] },
    id: "sudachi", title: "すだち香る塩ラーメン", shortTitle: "すだち塩",
    image: "images/sudachi-ramen.png", master: "gen", difficulty: "初級",
    ingredients: ["塩ラーメン", "すだち", "ねぎ"],
    soup: "塩",
    plating: "ねぎとすだちの緑を引き立てた",
    tasting: {
      action: "すだちを一枚絞ってスープを飲む",
      question: "すだちの香り",
      options: ["ほのか", "ほどよい", "強い"],
      tips: [
        "次は一枚多く絞って、香りの違いを比べよう。",
        "次は最後のひと口にも一枚絞ってみよう。",
        "次は絞らずに浮かべて、だしの香りも楽しもう。",
      ],
    },
    steps: ["すだちの輪切りを少しずつ重ねる"],
    focus: "すだちの重なりとねぎの彩り",
    message: "すだちとねぎを分けて、麺の黄色が映える塩ラーメンを作ってくれ。",
    hints: [
      "すだちは薄い輪切りにすると浮かべやすいぞ。",
      "器のふちに沿って並べてみよう。",
      "途中で一枚絞ると、酸味の変化も楽しめるぞ。",
    ],
  },
  {
    coaching: "片側に寄せると、油をまとった麺のつやが見えるよ。",
    quiz: { question: "ねぎをふんわり盛る準備は？", options: ["水に浸したままのせる", "ねぎの水気を切る"], answer: 1, hint: "水気を切ると、ねぎにごま油がよく絡むよ。" },
    serving: { target: "端", second: "重ねる", alternatives: ["ねぎを麺全体に広げてから油を注ぐ"] },
    id: "sesame", title: "香ばしいごま油ねぎラーメン", shortTitle: "ごま油ねぎ",
    image: "images/negi-yoseru.png", master: "hana", difficulty: "初級",
    ingredients: ["醤油カップ麺", "刻みねぎ", "ごま油"],
    soup: "醤油",
    plating: "ねぎの間から麺のつやを見せた",
    tasting: {
      action: "ねぎをほぐして麺に絡める",
      question: "ごま油の香り",
      options: ["ほのか", "ほどよい", "強い"],
      tips: [
        "ごま油を一滴だけ足して、ねぎと一緒に味わおう。",
        "次はねぎの半分だけに油を絡めて比べよう。",
        "次は油の量を半分にして、ねぎの香りを探そう。",
      ],
    },
    steps: ["ごま油を絡めたねぎを片側に寄せる"],
    focus: "ねぎを寄せて麺を見せる盛り付け",
    message: "刻みねぎを片側に寄せて、ごま油が香る醤油ラーメンにしてね。",
    hints: [
      "ねぎの水気を切ると、ふんわり盛れるよ。",
      "ごま油は少量から試そう。",
      "ねぎを散らしたときと見比べてみてね。",
    ],
  },
  {
    coaching: "焼き目が一列に見えると、香ばしさが伝わるよ。",
    quiz: { question: "たれの甘みを調整するには？", options: ["最初にたれを全部注ぐ", "味を見ながら少しずつ足す"], answer: 1, hint: "焼き鳥にも味があるから、まずスープとの相性を確かめよう。" },
    serving: { target: "中央", second: "別", alternatives: ["焼き鳥を切り刻んで散らす"] },
    id: "yakitori", title: "焼き鳥しょうゆラーメン", shortTitle: "焼き鳥しょうゆ",
    image: "images/training/yakitori.jpg", master: "maki", difficulty: "初級",
    ingredients: ["しょうゆラーメン", "焼き鳥", "ねぎ"],
    soup: "醤油",
    plating: "香ばしい焼き目を上に向けた",
    tasting: {
      action: "焼き鳥をスープに浸してもうひと口",
      question: "たれの甘み",
      options: ["控えめ", "ほどよい", "強い"],
      tips: [
        "次はたれを少し残し、食べる直前に塗ってみよう。",
        "次はねぎを一緒に食べて甘みの違いを比べよう。",
        "次はたれを軽くぬぐい、焼き目の香りを楽しもう。",
      ],
    },
    steps: ["串から外した焼き鳥を一列に並べる"],
    focus: "焼き鳥の向きをそろえること",
    message: "焼き鳥の焼き目を見せて、ねぎを添えた香ばしい一杯を作ってみて。",
    hints: [
      "焼き目のついた面を上に向けよう。",
      "大きい一切れを真ん中に置くとまとまるよ。",
      "ねぎを少し添えると、たれの色が引き立つよ。",
    ],
  },
  {
    coaching: "器の奥に立てると、麺を隠さず高さを出せるよ。",
    quiz: { question: "のりの食感を二通り楽しむには？", options: ["一枚ずつスープに浸す", "全部を最初から浸す"], answer: 0, hint: "乾いた一枚を残すと、パリッとした食感も試せるよ。" },
    serving: { target: "奥", second: "別", alternatives: ["のりを重ねてスープに寝かせる"] },
    id: "nori", title: "扇形の焼きのりしょうゆラーメン", shortTitle: "焼きのり醤油",
    image: "images/training/nori.jpg", master: "hana", difficulty: "初級",
    ingredients: ["しょうゆラーメン", "焼きのり", "ねぎ"],
    soup: "醤油",
    plating: "のりでほかの具材を隠さなかった",
    tasting: {
      action: "のりの半分を浸して麺を巻く",
      question: "のりの食感",
      options: ["しっとり", "歯切れがよい", "パリパリ"],
      tips: [
        "次は端だけを浸して、食感の差を比べてみよう。",
        "次は麺の量を変えて、巻きやすさを比べよう。",
        "次は一枚を丸ごと浸して、口どけを試そう。",
      ],
    },
    steps: ["焼きのりを器の奥に扇形に立てる"],
    focus: "扇形に開いたのりの高さ",
    message: "焼きのりを扇形に立てて、ねぎも見える醤油ラーメンにしてね。",
    hints: [
      "のりの下を麺と器の間に差し込もう。",
      "真ん中の一枚を少し高くすると扇らしくなるよ。",
      "食べる直前に立てると形を保ちやすいよ。",
    ],
  },
  {
    coaching: "中央に高く盛ると、スープの色も楽しめるよ。",
    quiz: { question: "もやしでスープが薄まるのを防ぐには？", options: ["ゆで汁ごと加える", "ゆでた後によく水を切る"], answer: 1, hint: "水を切ると、せっかくの塩味がぼやけにくいよ。" },
    serving: { target: "中央", second: "別", alternatives: ["もやしを押さえて平らにする"] },
    id: "sprouts", title: "山盛りもやしの塩ラーメン", shortTitle: "山盛りもやし塩",
    image: "images/training/sprouts.jpg", master: "maki", difficulty: "初級",
    ingredients: ["塩ラーメン", "ゆでもやし", "ねぎ"],
    soup: "塩",
    plating: "スープの色が見える余白を残した",
    tasting: {
      action: "山の下のもやしを麺と一緒に食べる",
      question: "もやしの歯ごたえ",
      options: ["やわらかい", "ほどよい", "シャキシャキ"],
      tips: [
        "次はゆでもやしを食べる直前に盛ってみよう。",
        "次は山の上と下で歯ごたえを比べてみよう。",
        "次はスープに浸した分と、山の上の分を比べよう。",
      ],
    },
    steps: ["ゆでもやしを真ん中に高く盛る"],
    focus: "もやしを崩さずに盛ること",
    message: "もやしを高く盛って、澄んだ塩スープも見える一杯にしてみて。",
    hints: [
      "もやしはしっかり水を切っておこう。",
      "箸で少しずつ積み重ねると高さが出るよ。",
      "手前にねぎを置くと白い山が際立つよ。",
    ],
  },
  {
    coaching: "一か所に寄せると、コーンの黄色がまとまって見えるよ。",
    quiz: { question: "コーンを沈みにくくするには？", options: ["水面から出た麺にのせる", "スープの深い所に落とす"], answer: 0, hint: "麺を台にすれば、一粒ずつすくいやすくなるよ。" },
    serving: { target: "端", second: "別", alternatives: ["コーンを全体に混ぜ込む"] },
    id: "sweetcorn", title: "つぶつぶコーン味噌ラーメン", shortTitle: "コーン味噌",
    image: "images/training/sweetcorn.jpg", master: "gen", difficulty: "初級",
    ingredients: ["味噌ラーメン", "コーン", "ねぎ"],
    soup: "味噌",
    plating: "黄色が映えるようにねぎを添えた",
    tasting: {
      action: "コーンを数粒すくって麺と食べる",
      question: "コーンの甘み",
      options: ["控えめ", "ほどよい", "強い"],
      tips: [
        "次はれんげにコーンを多めにのせてみよう。",
        "次はコーンとねぎを一緒にすくってみよう。",
        "次はコーンを広げて、ひと口の粒を減らそう。",
      ],
    },
    steps: ["コーンを麺の片側にまとめてのせる"],
    focus: "コーンをひと口ずつ楽しめる配置",
    message: "コーンの黄色にねぎの緑を効かせた味噌ラーメンを作ってくれ。",
    hints: [
      "麺が水面から出た所にのせると沈みにくいぞ。",
      "スプーンを使えば少しずつ置けるよ。",
      "コーンと麺を一緒にすくって食べてみよう。",
    ],
  },

  // 中級は二つの具材の色、味、食感を組み合わせる。
  {
    coaching: "黄身の隣にねぎを置くと、黄と緑が両方見えるよ。",
    quiz: { question: "柔らかい黄身を崩しにくい切り方は？", options: ["上から押しつぶして割る", "細い糸で切る"], answer: 1, hint: "糸を引いて切ると、断面がきれいに出るよ。" },
    serving: { target: "端", second: "別", alternatives: ["卵を切らずに丸ごとのせる","ねぎで黄身を覆う"] },
    id: "egg-miso", title: "半熟卵の濃厚味噌ラーメン", shortTitle: "半熟卵味噌",
    image: "images/training/egg-miso.jpg", master: "gen", difficulty: "中級",
    ingredients: ["味噌ラーメン", "半熟卵", "ねぎ"],
    soup: "味噌",
    plating: "黄身を上にして緑のねぎを添えた",
    tasting: {
      action: "黄身を少し崩してスープに溶く",
      question: "スープのコク",
      options: ["あっさり", "まろやか", "こってり"],
      tips: [
        "次はれんげの中で黄身を多めに溶いてみよう。",
        "次はねぎを加えて後味を比べてみよう。",
        "次は黄身を溶かさず、卵とスープを交互に楽しもう。",
      ],
    },
    steps: ["半熟卵を縦半分に切って並べる", "黄身の隣に刻んだねぎを盛る"],
    focus: "黄身の断面とねぎの緑の対比",
    message: "半熟卵のとろりとした黄身に、青ねぎが映える味噌ラーメンを頼むよ。",
    hints: [
      "糸で卵を切ると黄身が崩れにくいぞ。",
      "麺を土台にして、切り口を上に向けよう。",
      "ねぎは卵にかぶらないように添えよう。",
    ],
  },
  {
    coaching: "コーンを台にすると、バターが沈まず形を見せられるよ。",
    quiz: { question: "バターのコクを比べるには？", options: ["溶ける前と後で味わう", "全部溶けてから一度だけ飲む"], answer: 0, hint: "少しずつ溶ける間にコクの変化を楽しめるね。" },
    serving: { target: "中央", second: "重ねる", alternatives: ["コーンを器の縁に散らす","先にバターをスープに溶かす"] },
    id: "corn", title: "バター香るコーンラーメン", shortTitle: "バターコーン",
    image: "images/training/corn.jpg", master: "maki", difficulty: "中級",
    ingredients: ["味噌ラーメン", "コーン", "バター"],
    soup: "味噌",
    plating: "バターの形が残るうちに仕上げた",
    tasting: {
      action: "溶けたバターをコーンに絡める",
      question: "バターのコク",
      options: ["あっさり", "ほどよい", "濃厚"],
      tips: [
        "次はバターを薄く切り、コーン全体に絡めよう。",
        "次はバターが溶け切る前のコーンも味わおう。",
        "次はバターを半量にして、コーンの甘みを探そう。",
      ],
    },
    steps: ["コーンを中央に盛って平らにする", "上に角切りバターをのせて溶かす"],
    focus: "コーンの上でバターを溶かす工夫",
    message: "コーンの上でバターがゆっくり溶ける味噌ラーメンを作ってみて。",
    hints: [
      "コーンの頂上をスプーンの背で軽く押そう。",
      "バターは薄めの四角に切ると溶けやすいよ。",
      "半分溶けたところでコーンと絡めてみよう。",
    ],
  },
  {
    coaching: "肉味噌を中央にまとめると、溶かす量を調整できるよ。",
    quiz: { question: "辛さを自分好みに加減するには？", options: ["少しずつ味を見て溶く", "最初に全体を混ぜ切る"], answer: 0, hint: "肉味噌を少し残しながら、好みの辛さを探そう。" },
    serving: { target: "中央", second: "重ねる", alternatives: ["肉味噌を先にスープに溶く","ねぎと肉味噌を一度に混ぜ切る"] },
    id: "spicy", title: "ピリ辛肉味噌ラーメン", shortTitle: "ピリ辛肉味噌",
    image: "images/training/spicy.jpg", master: "gen", difficulty: "中級",
    ingredients: ["味噌ラーメン", "肉味噌", "ねぎ"],
    soup: "味噌",
    plating: "肉味噌の山にねぎの緑を添えた",
    tasting: {
      action: "肉味噌を少し溶いてスープを飲む",
      question: "肉味噌の辛さ",
      options: ["まろやか", "ピリ辛", "辛い"],
      tips: [
        "肉味噌をもう少しだけ溶き、辛さを比べてみよう。",
        "次はねぎと一緒に食べて、後味を比べよう。",
        "次は肉味噌を別皿にして、ひと口ずつ加えよう。",
      ],
    },
    steps: ["ピリ辛の肉味噌を麺の中央に盛る", "ねぎを重ねて少しずつ混ぜる"],
    focus: "肉味噌を溶く量で辛さを調整すること",
    message: "途中で肉味噌を溶かして、辛さを変えられる一杯を作ってくれ。",
    hints: [
      "肉味噌を一か所に寄せると辛さを調整しやすいぞ。",
      "ねぎは細かく刻むと肉味噌になじむよ。",
      "辛さを足すときは少しずつ味を確かめよう。",
    ],
  },
  {
    coaching: "トマトの赤でチーズの白を囲むと、色が引き立つよ。",
    quiz: { question: "トマトの果汁を残す向きは？", options: ["切り口を下にして押す", "切り口を上にする"], answer: 1, hint: "切り口を上にすると、かじるまで果汁を残せるよ。" },
    serving: { target: "端", second: "中央", alternatives: ["ミニトマトを丸ごと積む","粉チーズをスープ全体に溶く"] },
    id: "tomato", title: "トマトと粉チーズのラーメン", shortTitle: "トマトチーズ",
    image: "images/training/tomato.jpg", master: "maki", difficulty: "中級",
    ingredients: ["トマトラーメン", "ミニトマト", "粉チーズ"],
    soup: "トマト",
    plating: "トマトの輪の中央に粉チーズを添えた",
    tasting: {
      action: "粉チーズを混ぜてスープを飲む",
      question: "トマトの酸味",
      options: ["穏やか", "ほどよい", "強い"],
      tips: [
        "次は粉チーズを控えて、トマトの果汁を味わおう。",
        "次はトマトを一つつぶして、酸味の違いを探そう。",
        "次は粉チーズをひとつまみ足して比べよう。",
      ],
    },
    steps: ["半分に切ったトマトを円く並べる", "真ん中に粉チーズをふりかける"],
    focus: "トマトの酸味とチーズのコクの調和",
    message: "ミニトマトを輪に並べて、真ん中に粉チーズを添えた一杯にしてみて。",
    hints: [
      "トマトの切り口を上にすると果汁が残るよ。",
      "粉チーズはスプーンで中央に落とそう。",
      "チーズを混ぜる前後でスープを飲み比べよう。",
    ],
  },
  {
    coaching: "蒸し鶏とレモンを分けて盛ると白と黄の両方が見えるよ。",
    quiz: { question: "レモンの酸味を強くしすぎないコツは？", options: ["少し絞って一口ずつ確かめる", "最初に全部絞ってしまう"], answer: 0, hint: "蒸し鶏の風味が残る程度に、酸味を調整しよう。" },
    serving: { target: "中央", second: "手前", alternatives: ["蒸し鶏を大きな塊のままのせる","レモンは絞って取り出す"] },
    id: "lemon", title: "蒸し鶏とレモンの塩ラーメン", shortTitle: "蒸し鶏レモン",
    image: "images/training/lemon.jpg", master: "hana", difficulty: "中級",
    ingredients: ["塩ラーメン", "蒸し鶏", "レモン"],
    soup: "塩",
    plating: "鶏の白とレモンの黄色を両方見せた",
    tasting: {
      action: "蒸し鶏にレモンを数滴絞って食べる",
      question: "レモンの酸味",
      options: ["穏やか", "ほどよい", "強い"],
      tips: [
        "次は鶏を細く裂き、果汁が絡むようにしてみよう。",
        "次はスープにも一滴絞って後味を比べよう。",
        "次は絞らずに鶏の上に置き、香りを移してみよう。",
      ],
    },
    steps: ["蒸し鶏を細く裂いてふんわり盛る", "薄切りレモンを手前に重ねる"],
    focus: "白い蒸し鶏と黄色いレモンの重ね方",
    message: "蒸し鶏の白とレモンの黄色が重なる、爽やかな塩ラーメンにしてね。",
    hints: [
      "蒸し鶏は繊維に沿って裂くと長さをそろえやすいよ。",
      "レモンは皮の輪が見えるよう少しずらそう。",
      "食べる途中でレモンを押すと香りも楽しめるよ。",
    ],
  },
  {
    coaching: "焼き色を上に向け、ねぎの白さと並べてみよう。",
    quiz: { question: "しいたけの焼き色をそろえるには？", options: ["厚切りと薄切りを混ぜる", "同じ厚さに切る"], answer: 1, hint: "厚さをそろえると同じ時間で焼き色を付けやすいよ。" },
    serving: { target: "端", second: "別", alternatives: ["しいたけを焼かずに煮込む","ねぎを刻んでしいたけを覆う"] },
    id: "shiitake", title: "焼きしいたけと長ねぎのしょうゆラーメン", shortTitle: "焼きしいたけ",
    image: "images/training/shiitake.jpg", master: "hana", difficulty: "中級",
    ingredients: ["しょうゆラーメン", "しいたけ", "長ねぎ"],
    soup: "醤油",
    plating: "しいたけの焼き色に白いねぎを添えた",
    tasting: {
      action: "しいたけを長ねぎと一緒にかむ",
      question: "しいたけの香ばしさ",
      options: ["ほのか", "ほどよい", "強い"],
      tips: [
        "次はねぎを少なめにして、焼いた香りに注目しよう。",
        "次はしいたけの厚みを変えて香りを比べよう。",
        "次はねぎを多めに添え、後味の変化を試そう。",
      ],
    },
    steps: ["薄切りのしいたけをよく焼く", "斜め切りのねぎを添えて並べる"],
    focus: "焼き色を生かした濃淡の付け方",
    message: "しいたけの焼き色に白い長ねぎが映える醤油ラーメンを作ってね。",
    hints: [
      "しいたけは同じ厚さに切ると焼き色がそろうよ。",
      "かさの丸みをそろえて手前に並べよう。",
      "長ねぎは少し立てると奥行きが出るよ。",
    ],
  },

  // 上級は下ごしらえから味や香りの調整、仕上げまで行う。
  {
    coaching: "厚みをそろえ、煮汁を絡めると肉の断面と照りが引き立つよ。",
    quiz: { question: "煮汁で味が濃くなりすぎないようにするには？", options: ["残った煮汁を全部注ぐ", "スープを味見して少しずつ加える"], answer: 1, hint: "肉にも味が付いているよ。煮汁は照りが出る程度から試そう。" },
    serving: { target: "端", second: "中央", alternatives: ["厚さをばらばらに切る","煮汁を切って冷たいまま使う","肉を高く重ねてねぎで覆う"] },
    id: "chashu", title: "自家製チャーシューしょうゆラーメン", shortTitle: "チャーシュー",
    image: "images/training/chashu.jpg", master: "gen", difficulty: "上級",
    ingredients: ["しょうゆラーメン", "チャーシュー", "ねぎ"],
    soup: "醤油",
    plating: "肉の断面と照りを見せた",
    tasting: {
      action: "肉をスープに浸してもうひと口",
      question: "肉のやわらかさ",
      options: ["かため", "ほどよい", "やわらかい"],
      tips: [
        "次は一切れだけ薄く切り、かみ心地を比べよう。",
        "次は同じ厚みで、煮汁を絡める量を変えてみよう。",
        "次は少し厚めに切って、肉の歯ごたえを試そう。",
      ],
    },
    steps: ["自家製チャーシューを均等に切る", "煮汁を絡めて温め直す", "扇形に並べて中心にねぎをのせる"],
    focus: "肉の厚みと煮汁の染み込み方",
    message: "自家製チャーシューの厚みがひと目で伝わる醤油ラーメンを頼むよ。",
    hints: [
      "煮豚は冷めてから切ると厚みをそろえやすいぞ。",
      "煮汁は少量から絡め、スープの塩気と合わせよう。",
      "一切れずつ半分重ねればきれいな扇になるぞ。",
    ],
  },
  {
    coaching: "硬い野菜から炒めると、葉物がしんなりしすぎないよ。",
    quiz: { question: "野菜の食感をそろえるには？", options: ["硬いにんじんは薄く切る", "にんじんを葉物より厚く切る"], answer: 0, hint: "火の通りにくい野菜を薄くすると、葉物の食感を残せるよ。" },
    serving: { target: "中央", second: "別", alternatives: ["火の通りを考えず同じ厚さに切る","柔らかい葉物から炒める","野菜を平らに敷き詰める"] },
    id: "tanmen", title: "彩り豊かな野菜タンメン", shortTitle: "野菜タンメン",
    image: "images/training/tanmen.jpg", master: "hana", difficulty: "上級",
    ingredients: ["塩ラーメン", "季節の野菜", "きくらげ"],
    soup: "塩",
    plating: "きくらげの黒を野菜の間に見せた",
    tasting: {
      action: "野菜ときくらげを同時にかむ",
      question: "具材の歯ごたえ",
      options: ["やわらかい", "ほどよい", "しっかり"],
      tips: [
        "次はきくらげを少し大きく切って試そう。",
        "次は葉と茎を別々に食べて、食感を比べよう。",
        "次は茎を薄く切り、葉と一緒に食べてみよう。",
      ],
    },
    steps: ["火の通りに合わせて野菜を切る", "野菜ときくらげを硬い順に炒める", "きくらげと野菜を山形に盛る"],
    focus: "野菜の火の通りと立体的な彩り",
    message: "季節の野菜ときくらげの食感を生かした、彩り豊かなタンメンにしてね。",
    hints: [
      "にんじんは薄く、葉物は大きめに切ってみよう。",
      "きくらげも野菜と一緒にしっかり火を通そう。",
      "明るい野菜の間に黒いきくらげを見せてね。",
    ],
  },
  {
    coaching: "弱火で作る香味油と生の白髪ねぎで、香りの違いが出るよ。",
    quiz: { question: "白髪ねぎを長くそろえるには？", options: ["繊維に沿って切る", "繊維を横切って輪切りにする"], answer: 0, hint: "繊維に沿うと、長く細い白髪ねぎに仕上がるよ。" },
    serving: { target: "中央", second: "重ねる", alternatives: ["白い部分も全部みじん切りにする","強火で一気に焦がす","白髪ねぎを全部油に沈める"] },
    id: "aroma", title: "特製香味油のラーメン", shortTitle: "焦がしねぎ油",
    image: "images/training/aroma.jpg", master: "maki", difficulty: "上級",
    ingredients: ["しょうゆラーメン", "香味油", "香味野菜"],
    soup: "醤油",
    plating: "香味油に白髪ねぎをふんわり重ねた",
    tasting: {
      action: "香味油を麺に絡めてすすってみる",
      question: "焦がしねぎの香り",
      options: ["ほのか", "ほどよい", "強い"],
      tips: [
        "次は油を少し残して、途中で数滴足してみよう。",
        "次は白髪ねぎを絡めたときの香りを比べよう。",
        "次は油を半量にして、しょうゆの香りも探そう。",
      ],
    },
    steps: ["長ねぎの白い部分を細切りにする", "残りを刻み、弱火で香味油を作る", "麺に油を回しかけ白髪ねぎを盛る"],
    focus: "焦がしねぎの香りと白髪ねぎの食感",
    message: "焦がしねぎ油の香りと白髪ねぎの歯ごたえを楽しめる一杯を作ってみて。",
    hints: [
      "長ねぎは繊維に沿って切ると細長く仕上がるよ。",
      "刻みねぎがきつね色になったら火を止めよう。",
      "香味油は少しずつ加えて香りを確かめてね。",
    ],
  },
  {
    coaching: "青梗菜の水を切り、ごまだれをのばすと濃さがそろうよ。",
    quiz: { question: "辛さの変化を比べるには？", options: ["最初から全部混ぜ切る", "ラー油を少しずつ混ぜる"], answer: 1, hint: "混ぜる前にごまのコクを味わうと、ラー油の効果が分かるよ。" },
    serving: { target: "端", second: "別", alternatives: ["葉先を先にゆで、水気を残す","ごまだれを塊のまま入れる","ラー油を青梗菜の上だけに注ぐ"] },
    id: "tantan", title: "青梗菜とラー油のごま担々麺", shortTitle: "ごま担々麺",
    image: "images/training/tantan.jpg", master: "gen", difficulty: "上級",
    ingredients: ["担々麺", "青梗菜", "ラー油"],
    soup: "ごま担々",
    plating: "青梗菜の緑にラー油の赤で輪を描いた",
    tasting: {
      action: "ラー油の輪を崩して麺に絡める",
      question: "ラー油の辛さ",
      options: ["穏やか", "ピリ辛", "辛い"],
      tips: [
        "次はれんげの中で一滴足して、ごまの風味も比べよう。",
        "次は青梗菜と麺を一緒に食べて辛さを比べよう。",
        "次はラー油を別添えにして、一滴ずつ試そう。",
      ],
    },
    steps: ["青梗菜を茎からゆでて水気を切る", "ごまだれをスープで少しずつ溶く", "青梗菜を添えラー油で円を描く"],
    focus: "ごまだれをなめらかに溶き、辛みを調整",
    message: "青梗菜の緑をラー油の赤で囲んだ、ごまの香る担々麺を頼むよ。",
    hints: [
      "青梗菜の茎と葉でゆでる時間を変えよう。",
      "ごまだれに少量のスープを加え、先になじませよう。",
      "ラー油は数滴ずつ、外側から回しかけてみよう。",
    ],
  },
  {
    coaching: "殻を炒めてからだしを取ると、香ばしさが加わるよ。",
    quiz: { question: "海老の香りを生かす香菜の量は？", options: ["最初から全体を覆う", "少量から足す"], answer: 1, hint: "香菜を少しずつ足し、海老の香りとの釣り合いを探そう。" },
    serving: { target: "中央", second: "別", alternatives: ["海老の殻はだしに使わず捨てる","海老の身は別の湯でゆでる","香菜で海老の色を隠す"] },
    id: "shrimp", title: "海老だしと香菜の塩ラーメン", shortTitle: "海老だし塩",
    image: "images/training/shrimp.jpg", master: "maki", difficulty: "上級",
    ingredients: ["塩ラーメン", "殻付き海老", "香菜"],
    soup: "塩",
    plating: "海老の色が見えるように香菜を添えた",
    tasting: {
      action: "香菜の葉と海老だしを一緒に味わう",
      question: "海老だしの香り",
      options: ["ほのか", "ほどよい", "強い"],
      tips: [
        "次は香菜を一枚だけ浮かべ、海老の香りを探そう。",
        "次は香菜をちぎり、香りの変化を比べてみよう。",
        "次は香菜を少し増やし、後味の違いを試そう。",
      ],
    },
    steps: ["海老の殻を炒めてだしを取り、こす", "だしで海老の身に火を通す", "塩スープと合わせ香菜を添える"],
    focus: "殻から取るだしと香菜のバランス",
    message: "殻からだしを取って、海老の色が引き立つように香菜を添えてみて。",
    hints: [
      "殻は香ばしく炒めてから水を加えよう。",
      "海老の身は中心までしっかり加熱してね。",
      "香菜は最後に葉を数枚ずつ足してみよう。",
    ],
  },
  {
    coaching: "別々に焼くと、それぞれの焼き目と食感を生かせるよ。",
    quiz: { question: "焼き野菜の香ばしさを最初に味わうには？", options: ["スープに沈める前に一口", "スープに全部沈めてから一口"], answer: 0, hint: "最初の一口と、カレーが染みた後の一口を比べよう。" },
    serving: { target: "端", second: "別", alternatives: ["野菜をどちらも厚い輪切りにする","両方とも焼き目をつけずに煮る","焼き目を下にして積み重ねる"] },
    id: "curry", title: "焼きかぼちゃとなすのカレーラーメン", shortTitle: "焼き野菜カレー",
    image: "images/training/curry.jpg", master: "hana", difficulty: "上級",
    ingredients: ["カレーラーメン", "かぼちゃ", "なす"],
    soup: "カレー",
    plating: "焼き目を見せて黄と紫の野菜を広げた",
    tasting: {
      action: "かぼちゃを少し崩してスープに混ぜる",
      question: "かぼちゃの甘み",
      options: ["控えめ", "ほどよい", "強い"],
      tips: [
        "次はかぼちゃをもうひとさじ溶いて比べよう。",
        "次はなすに甘みの移ったスープを絡めてみよう。",
        "次はかぼちゃを崩さず、なすと交互に食べてみよう。",
      ],
    },
    steps: ["かぼちゃは薄切り、なすはくし切りに", "火の通りを見ながら別々に焼く", "焼き目を上にして放射状に並べる"],
    focus: "野菜の切り分けと焼き目を生かした配置",
    message: "焼いたかぼちゃとなすを扇形に並べたカレーラーメンを作ってね。",
    hints: [
      "先にかぼちゃの長さを決め、なすもそろえてみて。",
      "野菜は焼き目が付くまで動かさずに待とう。",
      "細い端を中心に寄せると、きれいに広がるよ。",
    ],
  },
];
