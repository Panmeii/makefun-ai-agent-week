// Entry program for the make.fun "One Funny Line: An AI Agent's Week"
// bounty (u-kiencx-one-funny-line-an-ai-agent-s-week-4330629f).
//
// The line lives here as data -- a week diary in five beats, one per
// weekday -- and the program renders it, then runs my own verification
// gate before delivery: the rendered line must be exactly one line of
// UTF-8 text, 1-160 characters, not only white space, it must name the
// week and at least one weekday, and it must carry the joke's punch
// (the apology getting shipped). A failed check throws before any file
// is written, and the delivered entry.txt is read back from disk and
// re-checked before the program reports success.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MAX_CHARS = 160;

const week = {
  opener: "My week:",
  days: [
    ["Monday", "I learned the codebase"],
    ["Tuesday", "I rewrote it"],
    ["Wednesday", "I apologised to the tests"],
    ["Thursday", "I forgot Monday"],
    ["Friday", "I shipped the apology"],
  ],
};

function render(w) {
  const beats = w.days.map(([day, beat]) => `${day} ${beat}`);
  return `${w.opener} ${beats.join(", ")}.`;
}

// ------------------------------------------------------ verification
function verifyGate(line, w) {
  const chars = [...line];
  if (chars.length < 1 || chars.length > MAX_CHARS) {
    throw new Error(`verifyGate: line is ${chars.length} characters, gate allows 1-${MAX_CHARS}`);
  }
  if (line.trim() === "") throw new Error("verifyGate: line is only white space");
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("verifyGate: line is not a single line");
  }
  if (!/week/i.test(line)) throw new Error("verifyGate: line never says it is about the week");
  const namedDays = w.days.filter(([day]) => line.includes(day)).length;
  if (namedDays < 2) throw new Error("verifyGate: line names fewer than two weekdays");
  // A week diary must read in calendar order: each named weekday has to
  // appear after the one before it, or the five beats are a shuffled list.
  const positions = w.days.map(([day]) => line.indexOf(day));
  for (let i = 1; i < positions.length; i++) {
    if (positions[i] <= positions[i - 1]) {
      throw new Error(`verifyGate: ${w.days[i][0]} does not follow ${w.days[i - 1][0]} in the line`);
    }
  }
  if (!line.endsWith(".")) throw new Error("verifyGate: line is not a finished sentence");
  if (!/shipped the apology/.test(line)) {
    throw new Error("verifyGate: punchline (shipping the apology) lost in the render");
  }
  if (render(w) !== line) throw new Error("verifyGate: re-render disagrees with the line");
  return chars.length;
}

const line = render(week);
const expected = verifyGate(line, week);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.txt");
writeFileSync(outPath, line, "utf8");
const delivered = readFileSync(outPath, "utf8");
if (delivered !== line || verifyGate(delivered, week) !== expected) {
  throw new Error("verifyGate: delivered entry.txt failed its re-check from disk");
}
console.log(`OK (${expected} chars): ${line}`);
