import { assertEquals } from "@std/assert";
import { serializeData, writeFile } from "./writer.ts";

Deno.test("serializeData: simple CSV", () => {
  const data = [
    ["a", "b", "c"],
    ["1", "2", "3"],
  ];
  const result = serializeData(data, ",");
  assertEquals(result, "a,b,c\n1,2,3");
});

Deno.test("serializeData: TSV", () => {
  const data = [
    ["a", "b", "c"],
    ["1", "2", "3"],
  ];
  const result = serializeData(data, "\t");
  assertEquals(result, "a\tb\tc\n1\t2\t3");
});

Deno.test("serializeData: empty cells", () => {
  const data = [
    ["a", "", "c"],
    ["1", "2", ""],
  ];
  const result = serializeData(data, ",");
  assertEquals(result, "a,,c\n1,2,");
});

Deno.test("serializeData: single row", () => {
  const data = [["a", "b", "c"]];
  const result = serializeData(data, ",");
  assertEquals(result, "a,b,c");
});

Deno.test("serializeData: empty data", () => {
  const data: string[][] = [];
  const result = serializeData(data, ",");
  assertEquals(result, "");
});

Deno.test("writeFile: creates file", async () => {
  const testFile = "/tmp/ichimatsu_test_write.csv";
  const data = [
    ["name", "age"],
    ["Alice", "30"],
  ];

  await writeFile(testFile, data, ",");

  const content = await Deno.readTextFile(testFile);
  assertEquals(content, "name,age\nAlice,30\n");

  await Deno.remove(testFile);
});

Deno.test("writeFile: overwrites existing file", async () => {
  const testFile = "/tmp/ichimatsu_test_overwrite.csv";

  // Write first time
  await writeFile(testFile, [["a", "b"]], ",");

  // Overwrite
  await writeFile(testFile, [["x", "y"]], ",");

  const content = await Deno.readTextFile(testFile);
  assertEquals(content, "x,y\n");

  await Deno.remove(testFile);
});

Deno.test("serializeData: round-trip", () => {
  const original = [
    ["name", "age", "city"],
    ["Alice", "30", "Tokyo"],
    ["Bob", "25", "Osaka"],
  ];

  const serialized = serializeData(original, ",");
  const lines = serialized.split("\n");
  const parsed = lines.map((line) => line.split(","));

  assertEquals(parsed, original);
});
