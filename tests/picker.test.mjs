import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import { test } from "node:test";
import { stripVTControlCharacters } from "node:util";

import { StoppedError, afterKey, pick, picked, screenLines, startState } from "../installer/picker.mjs";

const TOOLS = { text: "Which?", options: [{ name: "one" }, { name: "two" }, { name: "three" }] };
const MANY = { ...TOOLS, isMultiple: true, isTicked: true };

/** Gives the answer after these keys and Enter, or null when the question still waits. */
function answer(question, ...keys) {
  const state = [...keys, "return"].reduce((before, key) => afterKey(question, before, key), startState(question));
  return state.isDone ? picked(question, state) : null;
}

const shown = (question, state, size) => screenLines(question, state, size).map(stripVTControlCharacters);

test("the arrows move, and go around at the ends", () => {
  assert.deepEqual(answer(TOOLS), [0]);
  assert.deepEqual(answer(TOOLS, "down", "down"), [2]);
  assert.deepEqual(answer(TOOLS, "up"), [2]);
  assert.deepEqual(answer(TOOLS, "down", "down", "down"), [0]);
  assert.deepEqual(answer(TOOLS, "space", "a", "x", undefined), [0]);
});

test("Space ticks one, and A ticks all or none", () => {
  assert.deepEqual(answer(MANY), [0, 1, 2]);
  assert.deepEqual(answer(MANY, "down", "space"), [0, 2]);
  assert.deepEqual(answer(MANY, "a"), []);
  assert.deepEqual(answer(MANY, "space", "a"), [0, 1, 2]);
  assert.deepEqual(answer({ ...MANY, isTicked: false }), []);
});

test("a question that needs an answer waits for one, and says why", () => {
  const question = { ...MANY, isRequired: true };
  assert.equal(answer(question, "a"), null);
  const waiting = ["a", "return"].reduce((state, key) => afterKey(question, state, key), startState(question));
  assert.match(shown(question, waiting, { columns: 80, rows: 24 }).at(-1), /Tick at least one/);
});

test("the list fits a small terminal, and always shows the cursor", () => {
  const options = Array.from({ length: 16 }, (_, index) => ({ name: `skill-${index}`, note: "long text ".repeat(20) }));
  const question = { ...MANY, options };
  for (let [state, step] = [startState(question), 0]; step < 16; step += 1) {
    const lines = shown(question, state, { columns: 40, rows: 10 });
    assert.ok(lines.length < 10 && lines.every((line) => line.length < 40), lines.join("\n"));
    assert.ok(lines.some((line) => line.startsWith(`> [x] skill-${step}`)), `${step}: ${lines.join("\n")}`);
    state = afterKey(question, state, "down");
  }
});

test("Ctrl+C, Esc and a closed terminal stop, and give the terminal back", async () => {
  for (const leave of [(input) => input.write("\x03"), (input) => input.write("\x1b"), (input) => input.end()]) {
    const modes = [];
    const input = Object.assign(new PassThrough(), { setRawMode: (isRaw) => modes.push(isRaw) });
    const waiting = pick(TOOLS, { input, output: new PassThrough() });
    leave(input);
    await assert.rejects(waiting, StoppedError);
    assert.deepEqual(modes, [true, false]);
  }
});
