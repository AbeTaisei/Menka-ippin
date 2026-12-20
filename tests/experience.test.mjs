import { test } from "node:test";
import assert from "node:assert/strict";
import { trainingChallenges } from "../src/training.ts";
import { assess, checkBoard, emptyBoard, emptyCheck, reasonsFor, migrateHistory, rankFor, totalExperience } from "../src/experience.ts";

const pork = trainingChallenges.find(dish => dish.id === "chashu");
const complete = dish => ({
  technique: dish.quiz.answer, soup: dish.soup, main: true, garnish: true,
  finished: dish.steps.map((_, i) => i), arrangement: true, appetizing: true,
  before: dish.tasting.options[0], after: dish.tasting.options[1],
});

test("18 dishes award up to 100 points and XP for improvements only", () => {
  assert.equal(trainingChallenges.length, 18);
  for (const dish of trainingChallenges) {
    const full = complete(dish);
    const multiplier = { 初級: 1, 中級: 2, 上級: 3 }[dish.difficulty];
    const result = assess(dish, full, 0);
    assert.equal(result.score, 100);
    assert.equal(result.xp, multiplier * 100);
    assert.equal(assess(dish, full, 100).xp, 0);
    assert.equal(assess(dish, full, 92).xp, multiplier * 8);
    assert.equal(assess(dish, emptyCheck, 0).score, 0);
    const same = assess(dish, { ...full, after: full.before }, 0);
    assert.equal(same.points.食べ比べ, 10);
    assert.equal(same.tasteTip, dish.tasting.tips[0]);
    assert.equal(assess(dish, { ...full, after: "" }, 0).points.食べ比べ, 5);
  }
});

test("pork, broth, technique, presentation and tasting are independently checked", () => {
  const full = complete(pork);
  const missing = assess(pork, { ...full, main: false }, 0);
  assert.deepEqual(missing.points, { 具材: 5, スープ: 25, 手順: 0, 盛り付け: 0, 師匠の一問: 0, 食べ比べ: 0 });
  assert.equal(missing.tasteTip, undefined);
  assert.match(missing.next, /チャーシュー/);
  const mismatch = assess(pork, { ...full, soup: "塩" }, 90);
  assert.equal(mismatch.score, 75);
  assert.equal(mismatch.xp, 0);
  assert.match(mismatch.next, /醤油/);
  assert.equal(assess(pork, { ...full, finished: [0, 0, 1] }, 0).points.手順, 13);
  assert.equal(assess(pork, { ...full, arrangement: false }, 0).score, 85);
  assert.equal(assess(pork, { ...full, garnish: false }, 0).score, 50);
  assert.equal(assess(pork, { ...full, technique: undefined }, 0).score, 90);
  assert.equal(assess(pork, { ...full, finished: [] }, 0).score, 75);
});

function recipe(dish) {
  const { target, second } = dish.serving;
  const main = target === "端" ? "右" : target;
  const garnish = second === "重ねる" ? main : second === "別" ? "左" : second;
  return {
    soup: dish.soup, technique: dish.quiz.answer, actions: dish.steps,
    toppings: [{ name: dish.ingredients[1], zone: main }, { name: dish.ingredients[2], zone: garnish }],
  };
}

test("all 18 boards grade soup, toppings, preparation, layout and answer independently", () => {
  for (const dish of trainingChallenges) {
    const board = recipe(dish);
    const grade = fields => assess(dish, checkBoard(dish, { ...board, ...fields }), 0);
    assert.equal(dish.serving.alternatives.length, dish.steps.length);
    assert.equal(grade({ ...emptyBoard, soup: dish.soup }).score, 25);
    assert.equal(grade({ ...emptyBoard, soup: "その他" }).score, 0);
    const complete = grade({});
    assert.equal(complete.score, 90);
    assert.equal(complete.points.食べ比べ, 0);
    assert.equal(grade({ technique: 1 - dish.quiz.answer }).score, 80);
    assert.equal(grade({ technique: undefined }).score, 80);
    assert.equal(grade({ soup: "その他" }).score, 65);
    assert.equal(grade({ toppings: [] }).score, 25);
    assert.equal(grade({ toppings: [board.toppings[0]] }).score, 40);
    assert.equal(grade({ toppings: [board.toppings[1]] }).score, 30);
    assert.equal(grade({ actions: [] }).score, 65);
    assert.equal(grade({ actions: dish.serving.alternatives }).score, 65);
    const off = grade({ toppings: [{ ...board.toppings[0], zone: "手前" }, board.toppings[1]] });
    assert.equal(off.score, 75);
    assert.ok(off.next.includes("手前"));
    const badGarnish = grade({ toppings: [board.toppings[0], { ...board.toppings[1],
      zone: dish.serving.second === "別" ? board.toppings[0].zone : "左" }] });
    assert.equal(badGarnish.score, 85);
    assert.equal(assess(dish, complete.check, 90).xp, 0);
  }
});

test("critique identifies the actual mistake, the required step and the reason for lost points", () => {
  const wrong = checkBoard(pork, { ...recipe(pork), soup: "塩", actions: [pork.steps[0], pork.serving.alternatives[1], pork.steps[2]], technique: 1 - pork.quiz.answer });
  const report = reasonsFor(pork, wrong);
  assert.match(report.スープ, /塩.*醤油/);
  assert.ok(report.手順.includes(pork.serving.alternatives[1]));
  assert.ok(report.手順.includes(pork.steps[1]));
  assert.match(report.盛り付け, /5点/);
  assert.match(report.師匠の一問, /不正解/);
  const missing = checkBoard(pork, { ...recipe(pork), toppings: [{ name: "コーン", zone: "左" }] });
  assert.match(reasonsFor(pork, missing).具材, /コーン.*チャーシュー.*ねぎ/);
  assert.match(assess(pork, missing, 0).next, /チャーシュー/);
});

test("rank boundaries, samples and one-time legacy credit", () => {
  assert.deepEqual([0,149,150,649,650,1299,1300,2199,2200,3600].map(rankFor), [0,0,1,1,2,2,3,3,4,4]);
  const samples = [{ id: "demo-training-1" }, { id: "demo-training-2" }];
  assert.equal(totalExperience(migrateHistory(samples)), 0);
  const previous = Array.from({length: 4}, (_,i) => ({id: "old-" + i}));
  const migrated = migrateHistory([...previous, ...samples]);
  assert.equal(totalExperience(migrated), 650);
  const fresh = { id: "new", assessment: assess(pork, complete(pork), 0) };
  assert.equal(totalExperience(migrateHistory([fresh, ...migrated])), 950);
  assert.equal(totalExperience(migrateHistory([fresh, ...samples])), 300);
});
