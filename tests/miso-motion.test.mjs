import assert from "node:assert/strict";
import test from "node:test";
import { createHeadMotion } from "../src/studio/miso.js";

function sample(move, progress, frames, rate = 60) {
  let pose;
  for (let i = 0; i < frames; ++i) pose = move(progress, 1 / rate);
  return pose;
}

test("Miso eases from upright to the original portrait and can reverse mid-scroll", () => {
  const move = createHeadMotion();
  const initial = sample(move, -1, 10);
  const mid = sample(move, 0.7, 60);
  assert.ok(Math.abs(initial.angle + 0.33) < 1e-6);
  assert.ok(Math.abs(mid.angle - initial.angle / 2) < 0.001);
  const turn = sample(move, 1, 5);
  assert.ok(mid.angle < turn.angle && turn.angle < 0);
  assert.ok(turn.follow < 0, "the ears should trail the turn slightly");
  const reverse = sample(move, 0.3, 8);
  assert.ok(reverse.angle < turn.angle && reverse.follow > 0);
  const end = sample(move, 1.4, 60);
  assert.ok(Math.abs(end.angle) < 0.0004 && Math.abs(end.follow) < 0.0003);
  assert.ok(Math.abs(sample(move, 0, 60).angle - initial.angle) < 0.0001);
});

test("the head turns at the same speed across display refresh rates", () => {
  const angles = [30, 60, 120].map((rate) => sample(createHeadMotion(), 1, rate / 5, rate).angle);
  assert.ok(Math.max(...angles) - Math.min(...angles) < 1e-6);
});
