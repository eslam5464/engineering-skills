// Shows a question in the terminal and lets the user pick an answer with the keys.
import { emitKeypressEvents } from "node:readline";
import { styleText } from "node:util";

/** The user closed the terminal or pressed Ctrl+C or Esc. */
export class StoppedError extends Error {}

/**
 * A question for `pick`. Every option takes one line, so longer text belongs in `text`.
 *
 * @typedef {object} Question
 * @property {string} text
 * @property {{ name: string, note?: string }[]} options
 * @property {boolean} [isMultiple] Whether the user can tick several options, or none.
 * @property {boolean} [isTicked] Whether all options are ticked at the start.
 * @property {boolean} [isRequired] Whether at least one option must be ticked.
 *
 * @typedef {(question: Question) => Promise<number[]>} Ask Gives the picked positions, from 0.
 */

/** @returns The state at the start: where the cursor is, and which options are ticked. */
export function startState({ options, isTicked = false }) {
  return { cursor: 0, ticked: options.map(() => isTicked), isDone: false, problem: "" };
}

/** Gives the state after a key, named as in Node's keypress events. */
export function afterKey(question, state, key) {
  const { options, isMultiple = false, isRequired = false } = question;
  const move = (step) => ({ ...state, problem: "", cursor: (state.cursor + step + options.length) % options.length });
  if (key === "up") return move(-1);
  if (key === "down") return move(1);
  if (key === "return" || key === "enter") {
    const isMissing = isMultiple && isRequired && !state.ticked.includes(true);
    return isMissing ? { ...state, problem: "Tick at least one. " } : { ...state, isDone: true };
  }
  if (!isMultiple) return state;
  if (key === "space") {
    return { ...state, problem: "", ticked: state.ticked.map((isOn, index) => (index === state.cursor ? !isOn : isOn)) };
  }
  if (key === "a") return { ...state, problem: "", ticked: state.ticked.map(() => state.ticked.includes(false)) };
  return state;
}

/** Gives the positions, from 0, that the user picked. */
export function picked({ isMultiple = false }, { cursor, ticked }) {
  return isMultiple ? ticked.flatMap((isOn, index) => (isOn ? [index] : [])) : [cursor];
}

/**
 * Gives the lines to show. Each one fits the width, and together they fit the height,
 * because a terminal cannot redraw what has scrolled away.
 */
export function screenLines(question, state, { columns, rows }) {
  const { options, isMultiple = false } = question;
  const room = Math.min(options.length, Math.max(1, rows - 4));
  const first = Math.min(Math.max(0, state.cursor - room + 1), options.length - room);
  const cut = (line) => (line.length < columns ? line : `${line.slice(0, Math.max(0, columns - 4))}...`);

  const lines = options.slice(first, first + room).map(({ name, note }, offset) => {
    const index = first + offset;
    const box = isMultiple ? `[${state.ticked[index] ? "x" : " "}] ` : "";
    const line = cut(`${index === state.cursor ? ">" : " "} ${box}${name}${note ? `: ${note}` : ""}`);
    return index === state.cursor ? styleText("cyan", line) : line;
  });
  const more = room < options.length ? `${first + 1}-${first + room} of ${options.length}. ` : "";
  const keys = isMultiple ? "Up/Down: move, Space: tick, A: all or none, Enter: continue" : "Up/Down: move, Enter: choose";
  return [...lines, styleText("dim", cut(state.problem + more + keys))];
}

/**
 * Asks a question in the terminal.
 *
 * @param {Question} question
 * @returns {Promise<number[]>} The positions, from 0, that the user picked.
 * @throws {StoppedError} The user left without an answer.
 */
export function pick(question, { input = process.stdin, output = process.stdout } = {}) {
  let state = startState(question);
  let drawn = 0;
  const size = () => ({ columns: output.columns || 80, rows: output.rows || 24 });
  // The cursor stays at the end of the last line, so go up to the first one and clear.
  const clear = () => output.write(`${drawn > 1 ? `\x1b[${drawn - 1}A` : ""}\r\x1b[J`);
  const draw = () => {
    const lines = screenLines(question, state, size());
    output.write(lines.join("\n"));
    drawn = lines.length;
  };

  output.write(`\n${question.text}\n`);
  draw();
  return new Promise((resolve, reject) => {
    const finish = () => {
      input.off("keypress", onKey);
      input.off("end", onEnd);
      input.setRawMode(false);
      input.pause();
    };
    const onEnd = () => {
      finish();
      reject(new StoppedError());
    };
    const onKey = (_, key) => {
      if ((key.ctrl && ["c", "d"].includes(key.name)) || key.name === "escape") return onEnd();
      state = afterKey(question, state, key.name);
      clear();
      if (!state.isDone) return draw();
      const answer = picked(question, state);
      output.write(`${styleText("green", `> ${answer.map((index) => question.options[index].name).join(", ") || "None"}`)}\n`);
      finish();
      resolve(answer);
    };
    emitKeypressEvents(input);
    input.setRawMode(true);
    input.on("keypress", onKey);
    input.on("end", onEnd);
    input.resume();
  });
}
