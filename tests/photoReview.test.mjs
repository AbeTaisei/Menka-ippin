import { test } from "node:test";
import assert from "node:assert/strict";
import { trainingChallenges } from "../src/training.ts";
import { totalExperience } from "../src/experience.ts";
import { samplePhoto, sampleAdvice, sampleReview, measurePhoto, comparePhoto, sampleSize } from "../src/photoReview.ts";

function validate(result) {
  assert.equal(result.marks.reduce((sum, mark) => sum + mark.max, 0), 100);
  assert.equal(result.marks.reduce((sum, mark) => sum + mark.points, 0), result.score);
  for (const mark of result.marks) {
    assert.ok(Number.isInteger(mark.points) && mark.points >= 0 && mark.points <= mark.max);
    assert.ok(mark.reason.length > 0 && !mark.reason.includes("undefined"));
  }
}

test("all 18 pairs give feedback specific to their ingredients and photo", () => {
  const praise = new Set();
  for (const dish of trainingChallenges) {
    const after = sampleReview(dish, "after");
    const before = sampleReview(dish, "before");
    validate(before);
    validate(after);
    assert.ok(before.score < 90 && after.score >= 90);
    if (dish.id === "sesame") {
      assert.match(before.next, /麺が隠れて/);
      assert.equal(before.marks.find(mark => mark.label === "具材").points, 35);
      assert.doesNotMatch(before.next, /麺とスープだけ/);
    } else {
      assert.ok(before.score < 50);
      assert.equal(before.marks.find(mark => mark.label === "具材").points, 0);
    }
    assert.ok(before.next.includes(sampleAdvice(dish)));
    assert.ok(before.next.includes(dish.ingredients[1]) && before.next.includes(dish.ingredients[2]));
    assert.ok(before.marks[0].reason.includes(dish.soup));
    assert.deepEqual(sampleReview(dish, "before"), before);
    praise.add(after.next);
  }
  assert.equal(praise.size, 18);
});

test("each sample pair ends after two photos, including when restarting from an upload", () => {
  for (const dish of trainingChallenges) {
    const initial = samplePhoto(dish, "plain.jpg");
    const retry = samplePhoto(dish, "plain.jpg", "before");
    assert.equal(initial.source, "before");
    assert.equal(retry.source, "after");
    assert.notEqual(initial.image, retry.image);
    assert.deepEqual(samplePhoto(dish, "plain.jpg", "upload"), initial);
    assert.equal(samplePhoto(dish, "plain.jpg", "after"), undefined);
    if (dish.id === "sesame") assert.equal(initial.image, "images/negi-chirasu.png");
  }
});

test("sudachi uses its own finished photo and the changes account for the full gain", () => {
  const dish = trainingChallenges.find(dish => dish.id === "sudachi");
  const initial = sampleReview(dish, "before");
  const finished = sampleReview(dish, "after");
  assert.notEqual(samplePhoto(dish, "plain.jpg", "before").image, dish.image);
  assert.equal(initial.score, 32);
  assert.equal(finished.score, 95);
  assert.deepEqual(finished.marks.map((mark, index) => mark.points - initial.marks[index].points), [0,35,15,13]);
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
