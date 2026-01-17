import { assertEquals } from "@std/assert";
import { detectDelimiter, parse, parseLine, parseLines } from "./parser.ts";

Deno.test("parseLine: simple CSV", () => {
  const result = parseLine("a,b,c", ",");
  assertEquals(result, ["a", "b", "c"]);
});

Deno.test("parseLine: TSV", () => {
  const result = parseLine("a\tb\tc", "\t");
  assertEquals(result, ["a", "b", "c"]);
});

Deno.test("parseLine: empty cells", () => {
  const result = parseLine("a,,c", ",");
  assertEquals(result, ["a", "", "c"]);
});

Deno.test("parseLine: single cell", () => {
  const result = parseLine("hello", ",");
  assertEquals(result, ["hello"]);
});

Deno.test("parseLine: with trim", () => {
  const result = parseLine(" a , b , c ", ",", { trimWhitespace: true });
  assertEquals(result, ["a", "b", "c"]);
});

Deno.test("parseLines: multiple lines", () => {
  const lines = ["a,b,c", "1,2,3", "x,y,z"];
  const result = parseLines(lines, ",");
  assertEquals(result, [
    ["a", "b", "c"],
    ["1", "2", "3"],
    ["x", "y", "z"],
  ]);
});

Deno.test("parseLines: filters empty lines", () => {
  const lines = ["a,b,c", "", "1,2,3", "   ", "x,y,z"];
  const result = parseLines(lines, ",");
  assertEquals(result, [
    ["a", "b", "c"],
    ["1", "2", "3"],
    ["x", "y", "z"],
  ]);
});

Deno.test("parseLines: empty input", () => {
  const result = parseLines([], ",");
  assertEquals(result, []);
});

Deno.test("detectDelimiter: CSV", () => {
  const lines = ["a,b,c", "1,2,3", "x,y,z"];
  const result = detectDelimiter(lines);
  assertEquals(result.delimiter, ",");
  assertEquals(result.columnCount, 3);
});

Deno.test("detectDelimiter: TSV", () => {
  const lines = ["a\tb\tc", "1\t2\t3", "x\ty\tz"];
  const result = detectDelimiter(lines);
  assertEquals(result.delimiter, "\t");
  assertEquals(result.columnCount, 3);
});

Deno.test("detectDelimiter: pipe", () => {
  const lines = ["a|b|c", "1|2|3", "x|y|z"];
  const result = detectDelimiter(lines);
  assertEquals(result.delimiter, "|");
  assertEquals(result.columnCount, 3);
});

Deno.test("detectDelimiter: semicolon", () => {
  const lines = ["a;b;c", "1;2;3", "x;y;z"];
  const result = detectDelimiter(lines);
  assertEquals(result.delimiter, ";");
  assertEquals(result.columnCount, 3);
});

Deno.test("detectDelimiter: empty lines", () => {
  const lines = ["", "  ", ""];
  const result = detectDelimiter(lines);
  assertEquals(result.delimiter, ",");
  assertEquals(result.columnCount, 0);
});

Deno.test("detectDelimiter: single line", () => {
  const lines = ["a,b,c"];
  const result = detectDelimiter(lines);
  assertEquals(result.delimiter, ",");
  assertEquals(result.columnCount, 3);
});

Deno.test("detectDelimiter: inconsistent data prefers CSV", () => {
  const lines = ["a,b,c", "1|2|3"];
  const result = detectDelimiter(lines);
  // Should prefer comma as it appears in first line
  assertEquals(result.delimiter, ",");
});

Deno.test("parse: auto-detect CSV", () => {
  const lines = ["name,age,city", "Alice,30,Tokyo", "Bob,25,Osaka"];
  const result = parse(lines);
  assertEquals(result.delimiter, ",");
  assertEquals(result.data, [
    ["name", "age", "city"],
    ["Alice", "30", "Tokyo"],
    ["Bob", "25", "Osaka"],
  ]);
  assertEquals(result.warnings.length, 0);
});

Deno.test("parse: explicit delimiter", () => {
  const lines = ["name\tage\tcity", "Alice\t30\tTokyo"];
  const result = parse(lines, { delimiter: "\t" });
  assertEquals(result.delimiter, "\t");
  assertEquals(result.data, [
    ["name", "age", "city"],
    ["Alice", "30", "Tokyo"],
  ]);
});

Deno.test("parse: with trim", () => {
  const lines = [" name , age , city ", " Alice , 30 , Tokyo "];
  const result = parse(lines, { trimWhitespace: true });
  assertEquals(result.data, [
    ["name", "age", "city"],
    ["Alice", "30", "Tokyo"],
  ]);
});

Deno.test("parse: inconsistent columns warning", () => {
  const lines = ["a,b,c", "1,2", "x,y,z"];
  const result = parse(lines);
  assertEquals(result.warnings.length, 1);
  assertEquals(
    result.warnings[0],
    "Inconsistent column count: min=2, max=3",
  );
});

Deno.test("parse: empty input", () => {
  const result = parse([]);
  assertEquals(result.data, []);
  assertEquals(result.warnings.length, 0);
});

Deno.test("parse: only empty lines", () => {
  const result = parse(["", "  ", ""]);
  assertEquals(result.data, []);
});
