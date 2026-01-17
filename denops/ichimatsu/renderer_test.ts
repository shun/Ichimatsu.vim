import { assertEquals } from "@std/assert";
import { calculateColumnWidths, formatRow, renderTable } from "./renderer.ts";

Deno.test("calculateColumnWidths: simple data", () => {
  const data = [
    ["a", "bb", "ccc"],
    ["1", "22", "333"],
  ];
  const widths = calculateColumnWidths(data);
  assertEquals(widths, [3, 3, 3]); // min width is 3
});

Deno.test("calculateColumnWidths: varying lengths", () => {
  const data = [
    ["short", "medium text", "x"],
    ["a", "b", "very long text here"],
  ];
  const widths = calculateColumnWidths(data);
  assertEquals(widths, [5, 11, 19]);
});

Deno.test("calculateColumnWidths: respects max width", () => {
  const data = [
    ["a", "this is a very long text that should be capped"],
  ];
  const widths = calculateColumnWidths(data, { maxColumnWidth: 20 });
  assertEquals(widths, [3, 20]); // Second column capped at 20
});

Deno.test("calculateColumnWidths: respects min width", () => {
  const data = [
    ["a", "b", "c"],
  ];
  const widths = calculateColumnWidths(data, { minColumnWidth: 5 });
  assertEquals(widths, [5, 5, 5]);
});

Deno.test("calculateColumnWidths: empty data", () => {
  const widths = calculateColumnWidths([]);
  assertEquals(widths, []);
});

Deno.test("calculateColumnWidths: inconsistent columns", () => {
  const data = [
    ["a", "b", "c"],
    ["1", "2"],
    ["x", "y", "z", "extra"],
  ];
  const widths = calculateColumnWidths(data);
  assertEquals(widths, [3, 3, 3, 5]); // 4 columns total
});

Deno.test("formatRow: simple row", () => {
  const row = ["a", "b", "c"];
  const widths = [3, 3, 3];
  const result = formatRow(row, widths);
  assertEquals(result, "a    b    c  ");
});

Deno.test("formatRow: with padding", () => {
  const row = ["a", "b"];
  const widths = [3, 3];
  const result = formatRow(row, widths, { padding: 1 });
  assertEquals(result, "a   b  ");
});

Deno.test("formatRow: varying widths", () => {
  const row = ["short", "x"];
  const widths = [10, 5];
  const result = formatRow(row, widths);
  assertEquals(result, "short       x    ");
});

Deno.test("formatRow: empty row", () => {
  const row: string[] = [];
  const widths: number[] = [];
  const result = formatRow(row, widths);
  assertEquals(result, "");
});

Deno.test("renderTable: simple table", () => {
  const data = [
    ["name", "age"],
    ["Alice", "30"],
    ["Bob", "25"],
  ];
  const result = renderTable(data);

  assertEquals(result.columnWidths, [5, 3]);
  assertEquals(result.lines, [
    "name   age",
    "Alice  30 ",
    "Bob    25 ",
  ]);
});

Deno.test("renderTable: with options", () => {
  const data = [
    ["a", "b"],
    ["1", "2"],
  ];
  const result = renderTable(data, {
    minColumnWidth: 5,
    padding: 1,
  });

  assertEquals(result.columnWidths, [5, 5]);
  assertEquals(result.lines, [
    "a     b    ",
    "1     2    ",
  ]);
});

Deno.test("renderTable: empty data", () => {
  const result = renderTable([]);
  assertEquals(result.lines, []);
  assertEquals(result.columnWidths, []);
});

Deno.test("renderTable: single row", () => {
  const data = [["a", "b", "c"]];
  const result = renderTable(data);

  assertEquals(result.columnWidths, [3, 3, 3]);
  assertEquals(result.lines, ["a    b    c  "]);
});

Deno.test("renderTable: inconsistent columns", () => {
  const data = [
    ["a", "b", "c"],
    ["1", "2"],
  ];
  const result = renderTable(data);

  assertEquals(result.columnWidths, [3, 3, 3]);
  assertEquals(result.lines, [
    "a    b    c  ",
    "1    2       ", // Missing column gets padded
  ]);
});
