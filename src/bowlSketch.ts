// デモ内のレシピ図。文字入力は画像のマークアップに埋め込まない。
export const soups = new Map([
  ["醤油", "#99451d"], ["塩", "#ebc86f"], ["味噌", "#c86923"],
  ["豚骨", "#edcd98"], ["鶏白湯", "#ffebba"], ["魚介", "#b17b45"],
]);
export const noodles = new Map([["細麺", 2.3], ["中太麺", 3.5], ["太麺", 5.5], ["縮れ麺", 3.4]]);
export const garnishes = ["チャーシュー", "半熟卵", "ねぎ", "のり", "コーン", "バター", "もやし", "すだち"];

type Parts = { soup: string; noodle: string; ingredients: string; chashu: string; finish: string; condiments: string };
const repeat = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join("");

const pieces = new Map([
  ["チャーシュー", '<circle r="22" fill="#e4a176" stroke="#823d1d" stroke-width="3"/><path d="M3 1C0 6-5 1-3-3Q2-10 9-4C22 12-10 23-16 4Q-20-10-6-16" fill="none" stroke="#ffddad" stroke-width="5" stroke-linecap="round"/>'],
  ["半熟卵", '<ellipse rx="16" ry="21" fill="#fff9da" stroke="#cd8e45" stroke-width="2"/><ellipse cy="4" rx="11" ry="12" fill="#f58212" stroke="#fbab18" stroke-width="2"/><path d="M-7 3Q-6-4 0-4" fill="none" stroke="#ffdc77" stroke-width="3"/>'],
  ["のり", '<rect x="-15" y="-21" width="30" height="42" rx="2" fill="#233c31" stroke="#14281b"/>' + repeat(5, i => '<path d="M' + (i*5-12) + ' -19v36" stroke="#435846" stroke-dasharray="7 4"/>')],
  ["コーン", repeat(12, i => '<rect x="' + (i%4*9-18) + '" y="' + (Math.floor(i/4)*10-14+i%2*3) + '" width="9" height="10" rx="3" fill="#ffd33d" stroke="#de8a17"/>')],
  ["ねぎ", repeat(14, i => '<circle cx="' + (i%4*8-12+(i%3)*2) + '" cy="' + (Math.floor(i/4)*8-12-i%2*3) + '" r="4" stroke="' + (i%2 ? "#337330" : "#74a735") + '" stroke-width="3.5" fill="#d8ee84"/>')],
  ["バター", '<rect x="-12" y="-9" width="24" height="20" rx="2" fill="#e69d22"/><rect x="-12" y="-13" width="24" height="19" rx="2" fill="#fff193" stroke="#ffdf5c"/>'],
  ["もやし", repeat(9, i => '<path transform="rotate(' + (i*31) + ')" d="M-16 '+(i-7)+'q12-13 32 4" stroke="#fffada" stroke-width="3.5" fill="none"/><circle cx="'+(i*4-16)+'" cy="'+(i%3*10-9)+'" r="2.8" fill="#ebba44"/>')],
  ["すだち", '<circle r="17" fill="#ebf48a" stroke="#468138" stroke-width="4"/>' + repeat(8, i => '<path transform="rotate(' + (i*45) + ')" d="M0 0V15" stroke="#fff8cf" stroke-width="2"/>')],
]);
const positions = [[78,83,-18],[120,80,32],[97,119,24],[94,45,16],[49,116,24],[103,90,-15],[146,115,32],[129,144,-12]];
const sides = [[51,94,-25],[149,95,23],[68,137,-8],[132,137,16],[72,60,35],[131,58,11],[105,47,23],[100,154,-12]];

export function bowlSketch(recipe: Parts) {
  const { soup, noodle, chashu, ingredients, finish, condiments } = recipe;
  const broth = soups.get(soup) ?? (soup ? "#cc8843" : "#f9edd6");
  const width = noodles.get(noodle) ?? 3;
  const strands = noodle ? repeat(Math.floor(98/(width+1)), i => {
    const y = 51+i*(width+1);
    const d = noodle === "縮れ麺" ? "q8 -9 16 0" + "t16 0".repeat(9) : "q22 -12 44 0t44 0t44 0t44 0";
    const angle = finish.includes("まっすぐ") ? -90 : i%3*7-31;
    const path = '<path transform="rotate(' + angle + ' 100 100)" d="M18 ' + y + d + '"';
    return path + ' stroke="#a5561a" stroke-width="'+(width+1.6)+'"/>' + path + ' stroke="#ffdc77" stroke-width="'+width+'"/>';
  }) : "";
  const names = new Set([...(chashu && chashu !== "なし" ? ["チャーシュー"] : []), ...ingredients.split("・"), condiments, finish]);
  const placed = garnishes.filter(name => names.has(name) || (name === "のり" && names.has("焼きのり1枚")) || (name === "半熟卵" && names.has("卵")));
  const spread = finish.includes("左右に分け");
  const toppings = placed.map((name, i) => {
    const [x,y,angle] = finish.includes("奥に寄せて") && !i ? [100,54,15] : (spread ? sides : positions)[i];
    return '<g transform="translate('+x+' '+y+') rotate('+angle+')">'+pieces.get(name)+'</g>';
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <defs><radialGradient id="shade"><stop offset=".55" stop-color="#6d2600" stop-opacity="0"/><stop offset="1" stop-color="#6d2600" stop-opacity=".26"/></radialGradient>
    <clipPath id="broth"><circle cx="100" cy="100" r="74"/></clipPath></defs>
    <circle cx="100" cy="101" r="97" fill="#fdf7e8" stroke="#bc925b" stroke-width="3"/>
    <circle cx="100" cy="100" r="89" fill="none" stroke="#ad3928" stroke-width="6" stroke-dasharray="11 5"/>
    <circle cx="100" cy="100" r="81" fill="${broth}" stroke="#ba805a" stroke-width="1.5"/>
    <circle cx="100" cy="100" r="81" fill="url(#shade)"/>
    ${soup ? repeat(18,i=>'<circle cx="100" cy="'+(26+i%4*2)+'" r="'+(1+i%3)+'" transform="rotate('+(i*73)+' 100 100)" fill="#ffefaf" opacity=".55"/>') : ""}
    <g clip-path="url(#broth)" fill="none">${strands}</g>${toppings}
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
