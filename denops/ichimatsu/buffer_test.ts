import { assertEquals } from "@std/assert";
import {
  closeFile,
  detectEncoding,
  getTotalLines,
  getVisibleLines,
  openFile,
  readLines,
} from "./buffer.ts";

// Create test file
async function createTestFile(
  path: string,
  lines: string[],
): Promise<void> {
  await Deno.writeTextFile(path, lines.join("\n") + "\n");
}

// Cleanup test file
async function removeTestFile(path: string): Promise<void> {
  try {
    await Deno.remove(path);
  } catch {
    // Ignore errors
  }
}

Deno.test("openFile: small file", async () => {
  const testFile = "/tmp/ichimatsu_test_small.csv";
  const lines = ["a,b,c", "1,2,3", "x,y,z"];
  await createTestFile(testFile, lines);

  const state = await openFile(testFile);
  assertEquals(state.totalLines, 3);
  assertEquals(state.lineOffsets.length, 4); // +1 for EOF

  await closeFile(state);
  await removeTestFile(testFile);
});

Deno.test("openFile: empty file", async () => {
  const testFile = "/tmp/ichimatsu_test_empty.csv";
  await Deno.writeTextFile(testFile, "");

  const state = await openFile(testFile);
  assertEquals(state.totalLines, 0);

  await closeFile(state);
  await removeTestFile(testFile);
});

Deno.test("readLines: full range", async () => {
  const testFile = "/tmp/ichimatsu_test_read.csv";
  const lines = ["a,b,c", "1,2,3", "x,y,z"];
  await createTestFile(testFile, lines);

  const state = await openFile(testFile);
  const result = await readLines(state, 0, 3);

  assertEquals(result.lines, lines);
  assertEquals(result.startLine, 0);
  assertEquals(result.endLine, 3);

  await closeFile(state);
  await removeTestFile(testFile);
});

Deno.test("readLines: partial range", async () => {
  const testFile = "/tmp/ichimatsu_test_partial.csv";
  const lines = ["a,b,c", "1,2,3", "x,y,z", "p,q,r"];
  await createTestFile(testFile, lines);

  const state = await openFile(testFile);
  const result = await readLines(state, 1, 3);

  assertEquals(result.lines, ["1,2,3", "x,y,z"]);
  assertEquals(result.startLine, 1);
  assertEquals(result.endLine, 3);

  await closeFile(state);
  await removeTestFile(testFile);
});

Deno.test("readLines: single line", async () => {
  const testFile = "/tmp/ichimatsu_test_single.csv";
  const lines = ["a,b,c", "1,2,3", "x,y,z"];
  await createTestFile(testFile, lines);

  const state = await openFile(testFile);
  const result = await readLines(state, 1, 2);

  assertEquals(result.lines, ["1,2,3"]);
  assertEquals(result.startLine, 1);
  assertEquals(result.endLine, 2);

  await closeFile(state);
  await removeTestFile(testFile);
});

Deno.test("readLines: out of bounds", async () => {
  const testFile = "/tmp/ichimatsu_test_bounds.csv";
  const lines = ["a,b,c", "1,2,3"];
  await createTestFile(testFile, lines);

  const state = await openFile(testFile);
  const result = await readLines(state, 0, 100);

  assertEquals(result.lines, lines);
  assertEquals(result.startLine, 0);
  assertEquals(result.endLine, 2);

  await closeFile(state);
  await removeTestFile(testFile);
});

Deno.test("readLines: empty range", async () => {
  const testFile = "/tmp/ichimatsu_test_empty_range.csv";
  const lines = ["a,b,c", "1,2,3"];
  await createTestFile(testFile, lines);

  const state = await openFile(testFile);
  const result = await readLines(state, 5, 10);

  assertEquals(result.lines, []);
  assertEquals(result.startLine, 5);
  assertEquals(result.endLine, 5);

  await closeFile(state);
  await removeTestFile(testFile);
});

Deno.test("getVisibleLines: converts 1-indexed to 0-indexed", async () => {
  const testFile = "/tmp/ichimatsu_test_visible.csv";
  const lines = ["a,b,c", "1,2,3", "x,y,z"];
  await createTestFile(testFile, lines);

  const state = await openFile(testFile);
  const result = await getVisibleLines(state, {
    topline: 2, // Vim line 2 = index 1
    botline: 3, // Vim line 3 = index 2
    height: 10,
  });

  assertEquals(result.lines, ["1,2,3", "x,y,z"]);

  await closeFile(state);
  await removeTestFile(testFile);
});

Deno.test("getTotalLines: returns correct count", async () => {
  const testFile = "/tmp/ichimatsu_test_total.csv";
  const lines = ["a,b,c", "1,2,3", "x,y,z"];
  await createTestFile(testFile, lines);

  const state = await openFile(testFile);
  assertEquals(getTotalLines(state), 3);

  await closeFile(state);
  await removeTestFile(testFile);
});

Deno.test("detectEncoding: UTF-8 BOM", async () => {
  const testFile = "/tmp/ichimatsu_test_utf8bom.csv";
  const bom = new Uint8Array([0xEF, 0xBB, 0xBF]);
  const content = new TextEncoder().encode("test");
  const data = new Uint8Array(bom.length + content.length);
  data.set(bom);
  data.set(content, bom.length);
  await Deno.writeFile(testFile, data);

  const encoding = await detectEncoding(testFile);
  assertEquals(encoding, "utf-8");

  await removeTestFile(testFile);
});

Deno.test("detectEncoding: no BOM defaults to UTF-8", async () => {
  const testFile = "/tmp/ichimatsu_test_nobom.csv";
  await Deno.writeTextFile(testFile, "test");

  const encoding = await detectEncoding(testFile);
  assertEquals(encoding, "utf-8");

  await removeTestFile(testFile);
});
