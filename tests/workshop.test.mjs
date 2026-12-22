import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { trainingChallenges } from "../src/training.ts";
import { checkBoard } from "../src/experience.ts";
import { samplePhoto } from "../src/photoReview.ts";
import { bowlSketch, soups, noodles, garnishes } from "../src/bowlSketch.ts";
import { mixRecipe, bowlMenu, lessonIdea, reasonsFor, sameRecipe, saveTrial, trainingRecipe, trialIdeas, matchingIdea, editTrial, trialPhoto } from "../src/workshop.ts";

const sudachi = trainingChallenges.find(item => item.id === "sudachi");

function finished(dish) {
  const photo = samplePhoto(dish, "plain.jpg", "before");
  const submission = { id: "saved-" + dish.id, image: photo.image, photoReview: photo };
  return trainingRecipe(dish, submission);
}

test("a personal bowl carries each selection, including written ingredients, without duplicating pork", () => {
  const mix = { soup: "魚介", noodle: "縮れ麺", toppings: ["コーン", "チャーシュー"], extra: "メンマ、コーン・青菜" };
  const cup = mixRecipe(mix);
  assert.equal(cup.ingredients, "コーン・メンマ・青菜");
  assert.equal(cup.chashu, "チャーシュー");
  assert.equal(cup.title, "魚介の縮れ麺");
  assert.equal(mixRecipe({ ...mix, toppings: [], extra: "" }).ingredients, "なし");
  const renamed = editTrial(cup, { ...cup, title: "父の自信作" }, "soup", "塩");
  assert.equal(renamed.title, "父の自信作");
  assert.equal(editTrial(cup, cup, "soup", "塩").title, "塩の縮れ麺");
  assert.ok(!decodeURIComponent(bowlSketch({ ...cup, soup: "<text>user</text>" })).includes("<text>user"));
});

test("each broth, noodle and topping changes the sketch and each proposed trial changes the recipe", () => {
  const images = new Set();
  for (const soup of soups.keys()) for (const noodle of noodles.keys()) {
    const base = mixRecipe({ soup, noodle, toppings: [], extra: "" });
    for (const idea of trialIdeas(base)) assert.notEqual(base[idea.field], idea.value);
    images.add(bowlSketch(base));
    for (const name of garnishes) images.add(bowlSketch(mixRecipe({ soup, noodle, toppings: [name], extra: "" })));
  }
  assert.equal(images.size, soups.size * noodles.size * (1 + garnishes.length));
});

test("the plating tip adapts to a plain bowl, one topping and multiple toppings", () => {
  for (const toppings of [[], ["コーン"], ["コーン", "ねぎ"]]) {
    const base = mixRecipe({ soup: "塩", noodle: "細麺", toppings, extra: "" });
    const idea = lessonIdea(base, "sudachi");
    assert.match(idea.value, [/まっすぐ/, /奥/, /左右/][toppings.length]);
    assert.notEqual(bowlSketch(base), bowlSketch(editTrial(base, base, idea.field, idea.value)));
  }
});

test("the daily photo picker offers four distinct samples outside the current lesson", () => {
  for (const dish of trainingChallenges) {
    for (const practiced of [[], trainingChallenges.map(item => item.id)]) {
      const choices = bowlMenu(dish.id, practiced);
      assert.equal(choices.length, 4);
      assert.equal(new Set(choices.map(item => item.image)).size, 4);
      assert.equal(new Set(choices.map(item => item.id)).size, 4);
      for (const item of choices) {
        assert.notEqual(item.image, dish.image);
        assert.notEqual(item.image, finished(dish).image);
        assert.ok(item.title && item.reason && item.noodle && item.soup && item.ingredients);
        assert.ok(existsSync(new URL("../public/" + item.image, import.meta.url)));
      }
    }
  }
});

test("editing a personal choice keeps its own name, soup and image without importing the lesson", () => {
  const choices = bowlMenu("corn", ["corn", "lemon"]);
  assert.ok(choices.every(choice => !["menu-corn", "menu-lemon"].includes(choice.id)));
  const base = { ...choices[0], title: "日曜の一杯", commitment: "肉多め" };
  const trial = editTrial(base, base, "noodle", "太麺");
  assert.equal(trial.title, "日曜の一杯");
  assert.equal(trial.commitment, "肉多め");
  assert.equal(trial.soup, base.soup);
  assert.equal(trialPhoto(base, trial), base.image);
  assert.notEqual(trialPhoto(base, trial), finished(sudachi).image);
});

test("a technique from any lesson can be applied to another bowl without importing the lesson recipe", () => {
  const techniques = new Set();
  for (const dish of trainingChallenges) {
    const base = { ...bowlMenu(dish.id, [dish.id])[0], commitment: "" };
    const idea = lessonIdea(base, dish.id);
    const trial = editTrial(base, base, idea.field, idea.value);
    techniques.add(idea.value);
    assert.equal(trial.soup, base.soup);
    assert.equal(trial.ingredients, base.ingredients);
    assert.equal(trial.finish, idea.value);
    assert.equal(sameRecipe(base, trial), false);
    assert.equal(trial.commitment, "");
    assert.equal(reasonsFor(base, trial).length, 2);
    assert.ok(reasonsFor(base, trial).every(reason => typeof reason === "string" && reason.length));
  }
  assert.equal(techniques.size, trainingChallenges.length);
});

test("the sudachi plating lesson can inspire a butter corn trial with a distinct photo and personal reasons", () => {
  const base = { ...bowlMenu("sudachi", [])[0], commitment: "" };
  const idea = lessonIdea(base, "sudachi");
  const trial = editTrial(base, base, idea.field, idea.value);
  assert.equal(base.image, "images/training/sweetcorn.jpg");
  assert.equal(trial.title, "バターコーン味噌");
  assert.equal(trialPhoto(base, trial), "images/training/corn.jpg");
  assert.ok(existsSync(new URL("../public/" + trialPhoto(base, trial), import.meta.url)));
  assert.match(reasonsFor(base, trial)[0], /甘み/);
  assert.match(reasonsFor(base, trial)[1], /盛り付け/);
  assert.equal(trialPhoto(base, { ...trial, image: "my-photo.jpg" }), "my-photo.jpg");
  assert.deepEqual(editTrial(base, trial, idea.field, base.finish), base);
});

test("a custom name from the lunch record survives the matching trial without losing its preview", () => {
  const sample = bowlMenu("sudachi", [])[0];
  const base = { ...sample, title: "親子の味噌ラーメン", commitment: "" };
  const idea = lessonIdea(base, "sudachi");
  const trial = editTrial(base, base, idea.field, idea.value);
  assert.equal(trial.title, base.title);
  assert.equal(trialPhoto(base, trial), idea.preview);
  assert.equal(editTrial(base, trial, idea.field, base.finish).title, base.title);
});

test("a trial changes the recipe, not just the name, picture, whitespace or notes", () => {
  const base = finished(sudachi);
  for (const patch of [{title:"理想の一杯"}, {image:"custom.jpg"}, {commitment:"香り"}, {finish:""}, {noodle:" 中太麺 "}]) {
    const next = { ...base, ...patch };
    assert.equal(sameRecipe(base, next), true);
    assert.equal(saveTrial(base, [], next), undefined);
  }
});

test("revisiting an earlier trial preserves its number and the other recipes", () => {
  const base = finished(sudachi);
  const first = editTrial(base, base, "noodle", "細麺");
  const second = editTrial(base, first, "noodle", "太麺");
  const saved = saveTrial(base, [], first);
  assert.equal(saved.compareIndex, 0);
  const more = saveTrial(base, saved.trials, second);
  assert.equal(more.compareIndex, 1);
  assert.deepEqual(more.trials, [first, second]);
  const renamed = { ...first, title: "一番の細麺" };
  const again = saveTrial(base, more.trials, renamed);
  assert.equal(again.compareIndex, 2);
  assert.deepEqual(again.trials, [renamed, second]);
  assert.deepEqual(more.trials, [first, second]);
});

test("every completed photo lesson supplies the next chapter's starting recipe", () => {
  assert.equal(trainingChallenges.length, 18);
  for (const dish of trainingChallenges) {
    const base = finished(dish);
    assert.equal(base.id, "saved-" + dish.id);
    assert.equal(base.title, dish.title);
    assert.equal(base.image, samplePhoto(dish, "plain.jpg", "before").image);
    assert.equal(base.soup, dish.soup);
    const ingredients = [base.chashu, base.ingredients, base.aromaticOil].filter(x => x !== "なし").flatMap(x => x.split("・"));
    assert.deepEqual(ingredients.sort(), dish.ingredients.slice(1).sort());
    const ideas = trialIdeas(base);
    assert.equal(ideas.length, 2);
    assert.equal(ideas[1].field, dish.id === "chashu" ? "noodle" : "chashu");
    for (const idea of ideas) {
      const trial = editTrial(base, base, idea.field, idea.value);
      assert.notEqual(trial[idea.field], base[idea.field]);
      assert.equal(matchingIdea(base, trial)?.goal, idea.goal);
      if (dish.id !== "sudachi") assert.equal(trialPhoto(base, trial), base.image);
    }
  }
});

test("a matching sudachi trial has its own name and photo, which revert with the recipe", () => {
  const base = finished(sudachi);
  assert.equal(trialPhoto(base, base), "images/training/sudachi-finish.jpg");
  for (const idea of trialIdeas(base)) {
    const trial = editTrial(base, base, idea.field, idea.value);
    const photo = trialPhoto(base, trial);
    assert.notEqual(trial.title, base.title);
    assert.match(trial.title, /すだち塩/);
    assert.equal(photo, idea.preview);
    assert.ok(existsSync(new URL("../public/" + photo, import.meta.url)));
    assert.equal(trialPhoto(base, { ...trial, image: "own.jpg" }), "own.jpg");
    const other = editTrial(base, trial, "soup", "味噌");
    assert.equal(trialPhoto(base, other), base.image);
    assert.equal(other.title, base.title);
    assert.deepEqual(editTrial(base, trial, idea.field, base[idea.field]), base);
    const renamed = editTrial(base, { ...trial, title: "日曜のごほうび" }, "noodle", "太麺");
    assert.equal(renamed.title, "日曜のごほうび");
    assert.equal(trialPhoto(base, renamed), base.image);
  }
});

test("personal photos are never replaced or treated as detected ingredients", () => {
  const base = trainingRecipe(sudachi, { id: "upload", image: "family.jpg", photoReview: { source: "upload" } });
  assert.equal(base.image, "family.jpg");
  assert.match(base.date, /レシピ案/);
  assert.equal(base.noodle, "");
  const trial = editTrial(base, base, "condiments", "刻み大葉");
  assert.equal(trialPhoto(base, trial), "family.jpg");
  assert.ok(trialIdeas(base).every(idea => !idea.preview));
});

test("manual submissions keep the extra ingredients and the cook's own idea", () => {
  const base = trainingRecipe(sudachi, {
    id: "manual", image: "own.jpg", ingredients: "塩、すだち、ねぎ、メンマ、味玉",
    effort: "ねぎは右に寄せた", assessment: { check: { soup: "塩", main: true, garnish: true } },
  });
  assert.equal(base.ingredients, "すだち・ねぎ・メンマ・味玉");
  assert.equal(base.commitment, "ねぎは右に寄せた");
});

test("the plating activity carries over the actual soup and toppings", () => {
  const check = checkBoard(sudachi, {
    soup: "醤油", toppings: [{ name: "チャーシュー", zone: "中央" }, { name: "ねぎ", zone: "奥" }], actions: [],
  });
  const base = trainingRecipe(sudachi, { id: "board", image: "bowl.png", assessment: { check } });
  assert.equal(base.soup, "醤油");
  assert.equal(base.ingredients, "ねぎ");
  assert.equal(base.chashu, "チャーシュー");
  assert.equal(base.image, "bowl.png");
  assert.equal(trialIdeas(base)[1].field, "noodle");
});
