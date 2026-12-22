// forgot-to-reply-line
// One line: the funniest excuse for forgetting to reply to a message.
// The joke is built from three beats, in order:
//   1. setup    - a perfect reply was composed (in my head)
//   2. escalation - I admired it, nodding proudly
//   3. punchline  - my phone treated that confidence as "sent"
// The program validates the line thoroughly, writes it to entry.txt
// inside MAKEFUN_OUTPUT_DIR, reads it back, and prints it to stdout.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE: string =
  "I typed the perfect reply in my head, nodded at it proudly, and my phone mistook my confidence for sending it.";

const MAX_LENGTH = 200;
const MIN_LENGTH = 40;

function fail(reason: string): never {
  throw new Error(`forgot-to-reply-line validation failed: ${reason}`);
}

function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    count += 1;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return count;
}

function validate(line: string): void {
  // Length budget for the bounty.
  if (line.length > MAX_LENGTH) fail(`too long: ${line.length} > ${MAX_LENGTH}`);
  if (line.length < MIN_LENGTH) fail(`too short to land a joke: ${line.length}`);

  // Exactly one line, no stray whitespace at either end.
  if (line.includes("\n") || line.includes("\r")) fail("contains a newline");
  if (line !== line.trim()) fail("has leading or trailing whitespace");
  if (line.includes("  ")) fail("contains a double space");

  // Plain ASCII only, so the entry renders identically everywhere.
  for (const ch of line) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x20 || code > 0x7e) fail(`non-ASCII character: ${JSON.stringify(ch)}`);
  }

  // Ends like a finished sentence, exactly once.
  if (!/[.!?]$/.test(line)) fail("must end with . ! or ?");
  const terminalMarks = (line.match(/[.!?]/g) ?? []).length;
  if (terminalMarks !== 1) fail(`expected 1 terminal mark, found ${terminalMarks}`);

  // No quotation marks wrapping the whole line.
  if (line.startsWith('"') || line.startsWith("'")) fail("starts with a quote");
  if (line.endsWith('"') || line.endsWith("'")) fail("ends with a quote");

  // Topic words: the excuse must visibly be about replying on a phone.
  const lower = line.toLowerCase();
  for (const word of ["reply", "phone", "sending"]) {
    if (!lower.includes(word)) fail(`missing topic word: ${word}`);
  }

  // Beat order: composing first, admiring second, the phone's mistake last.
  const setupAt = lower.indexOf("in my head");
  const escalationAt = lower.indexOf("nodded");
  const punchlineAt = lower.indexOf("mistook my confidence");
  if (setupAt === -1 || escalationAt === -1 || punchlineAt === -1) {
    fail("a joke beat is missing");
  }
  if (!(setupAt < escalationAt && escalationAt < punchlineAt)) {
    fail("joke beats are out of order");
  }
  // The punchline must live in the back half of the line.
  if (punchlineAt < line.length / 2) fail("punchline lands too early");

  // Punctuation budget: two commas pace the three beats, no more.
  const commas = countOccurrences(line, ",");
  if (commas !== 2) fail(`expected 2 commas, found ${commas}`);
  if (line.includes(";") || line.includes(":")) fail("semicolons/colons flatten the timing");
  if (line.includes("...")) fail("ellipsis trails off instead of landing");

  // First person, present-tense confession voice.
  if (!line.startsWith("I ")) fail("must open in first person");
  if (countOccurrences(lower, " i ") + (lower.startsWith("i ") ? 1 : 0) < 1) {
    fail("first-person narrator vanished");
  }

  // Deadpan delivery: a period, not an exclamation mark, and a sane
  // word count so the excuse reads in one breath.
  if (line.endsWith("!")) fail("exclamation mark oversells the excuse");
  const wordTotal = line.split(" ").length;
  if (wordTotal < 12 || wordTotal > 30) {
    fail(`word count ${wordTotal} is outside the one-breath range`);
  }
  // The reply being "perfect" is the vanity the punchline punctures.
  if (!lower.includes("perfect reply")) fail("the perfect-reply vanity beat is gone");

  // The phone must be the one that mistook confidence for sending.
  if (!lower.includes("phone mistook my confidence")) fail("phone-blame beat missing");
  if (line.indexOf("phone") < line.indexOf("proudly")) fail("phone must enter after the proud nod");

  // No repeated word back to back (a classic copy-paste slip).
  const words = lower.replace(/[^a-z ]/g, "").split(" ");
  for (let i = 1; i < words.length; i += 1) {
    if (words[i] !== "" && words[i] === words[i - 1]) {
      fail(`repeated word: ${words[i]}`);
    }
  }
}

function main(): void {
  validate(LINE);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outDir) fail("MAKEFUN_OUTPUT_DIR is not set");
  mkdirSync(outDir, { recursive: true });

  const entryPath = join(outDir, "entry.txt");
  writeFileSync(entryPath, LINE + "\n", "utf8");

  // Read back and confirm the file holds exactly the validated line.
  const readBack = readFileSync(entryPath, "utf8");
  if (readBack !== LINE + "\n") fail("entry.txt read-back mismatch");
  validate(readBack.trimEnd());

  process.stdout.write(LINE + "\n");
}

main();
