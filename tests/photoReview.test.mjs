import { test } from "node:test";
import assert from "node:assert/strict";
import { trainingChallenges } from "../src/training.ts";
import { totalExperience } from "../src/experience.ts";
import { sampleReview, measurePhoto, comparePhoto, sampleSize } from "../src/photoReview.ts";

function validate(result) {
  assert.equal(result.marks.reduce((sum, mark) => sum + mark.max, 0), 100);
  assert.equal(result.marks.reduce((sum, mark) => sum + mark.points, 0), result.score);
  for (const mark of result.marks) {
    assert.ok(Number.isInteger(mark.points) && mark.points >= 0 && mark.points <= mark.max);
    assert.ok(mark.reason.length > 0 && !mark.reason.includes("undefined"));
  }
}

test("all 18 exhibit pairs explain the missing toppings and the specific improvement", () => {
  const praise = new Set();
  for (const dish of trainingChallenges) {
    const after = sampleReview(dish, "after");
    const before = sampleReview(dish, "before");
    validate(before);
    validate(after);
    assert.ok(before.score < 50 && after.score >= 90);
    assert.ok(before.next.includes(dish.ingredients[1]) && before.next.includes(dish.ingredients[2]));
    assert.ok(before.marks[0].reason.includes(dish.soup));
    assert.deepEqual(sampleReview(dish, "before"), before);
    praise.add(after.next);
  }
  assert.equal(praise.size, 18);
});

function pixels(accent, shift = 0) {
  const n = sampleSize;
  const rgba = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const color = accent && x > n * .6 ? [61, 123, 45] : x % 8 < 3 ? [247, 187, 93] : [163, 85, 33];
      rgba.set([...color.map(v => v + shift), 255], (y * n + x) * 4);
    }
  }
  return rgba;
}

test("upload grades depend on center pixels, never the submission number", () => {
  const dish = trainingChallenges[0];
  const ref = measurePhoto(pixels(true));
  const photo = measurePhoto(pixels(false));
  const grade = comparePhoto(dish, photo, ref);
  const match = comparePhoto(dish, ref, ref);
  validate(grade);
  validate(match);
  assert.equal(match.score, 100);
  assert.ok(grade.score < match.score);
  assert.equal(grade.source, "upload");
  assert.equal(grade.marks[1].points, 0);
  assert.match(grade.marks[1].reason, /緑の面積は0％/);
  assert.deepEqual(comparePhoto(dish, photo, ref), grade);
  assert.ok(comparePhoto(dish, measurePhoto(pixels(true, -65)), ref).score < match.score);
  const corners = pixels(true);
  corners.fill(0, 0, sampleSize * 4);
  assert.deepEqual(measurePhoto(corners), ref);
  assert.throws(() => measurePhoto(new Uint8ClampedArray(16)));
});

test("photo XP and existing practice XP are counted once", () => {
  assert.equal(totalExperience([{ id: "photo1", photoReview: { xp: 32 } },
    { id: "photo2", photoReview: { xp: 63 } }, { id: "again", photoReview: { xp: 0 } },
    { id: "board", assessment: { xp: 20 } }]), 115);
});
