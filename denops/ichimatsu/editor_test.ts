import { assertEquals } from "@std/assert";
import {
  applyEdit,
  deleteColumn,
  deleteRow,
  getCellPosition,
  insertColumn,
  insertRow,
  updateCell,
} from "./editor.ts";

Deno.test("getCellPosition: first cell", () => {
  const columnWidths = [5, 5, 5];
  const padding = 2;
  const pos = getCellPosition(0, 0, columnWidths, padding);
  assertEquals(pos, { row: 0, col: 0 });
});

Deno.test("getCellPosition: second cell", () => {
  const columnWidths = [5, 5, 5];
  const padding = 2;
  const pos = getCellPosition(0, 8, columnWidths, padding);
  assertEquals(pos, { row: 0, col: 1 });
});

Deno.test("getCellPosition: third cell", () => {
  const columnWidths = [5, 5, 5];
  const padding = 2;
  const pos = getCellPosition(0, 15, columnWidths, padding);
  assertEquals(pos, { row: 0, col: 2 });
});

Deno.test("getCellPosition: different row", () => {
  const columnWidths = [5, 5, 5];
  const padding = 2;
  const pos = getCellPosition(2, 8, columnWidths, padding);
  assertEquals(pos, { row: 2, col: 1 });
});

Deno.test("updateCell: existing cell", () => {
  const data = [
    ["a", "b", "c"],
    ["1", "2", "3"],
  ];
  const result = updateCell(data, 0, 1, "X");
  assertEquals(result, [
    ["a", "X", "c"],
    ["1", "2", "3"],
  ]);
});

Deno.test("updateCell: extend row", () => {
  const data = [
    ["a", "b"],
  ];
  const result = updateCell(data, 0, 3, "X");
  assertEquals(result, [
    ["a", "b", "", "X"],
  ]);
});

Deno.test("updateCell: out of bounds row", () => {
  const data = [
    ["a", "b"],
  ];
  const result = updateCell(data, 5, 0, "X");
  assertEquals(result, data);
});

Deno.test("updateCell: immutable", () => {
  const data = [
    ["a", "b"],
  ];
  const result = updateCell(data, 0, 0, "X");
  assertEquals(data, [["a", "b"]]); // Original unchanged
  assertEquals(result, [["X", "b"]]);
});

Deno.test("insertRow: at beginning", () => {
  const data = [
    ["a", "b"],
    ["1", "2"],
  ];
  const result = insertRow(data, 0, ["x", "y"]);
  assertEquals(result, [
    ["x", "y"],
    ["a", "b"],
    ["1", "2"],
  ]);
});

Deno.test("insertRow: in middle", () => {
  const data = [
    ["a", "b"],
    ["1", "2"],
  ];
  const result = insertRow(data, 1, ["x", "y"]);
  assertEquals(result, [
    ["a", "b"],
    ["x", "y"],
    ["1", "2"],
  ]);
});

Deno.test("insertRow: empty row", () => {
  const data = [
    ["a", "b"],
  ];
  const result = insertRow(data, 0);
  assertEquals(result, [
    [],
    ["a", "b"],
  ]);
});

Deno.test("deleteRow: first row", () => {
  const data = [
    ["a", "b"],
    ["1", "2"],
    ["x", "y"],
  ];
  const result = deleteRow(data, 0);
  assertEquals(result, [
    ["1", "2"],
    ["x", "y"],
  ]);
});

Deno.test("deleteRow: middle row", () => {
  const data = [
    ["a", "b"],
    ["1", "2"],
    ["x", "y"],
  ];
  const result = deleteRow(data, 1);
  assertEquals(result, [
    ["a", "b"],
    ["x", "y"],
  ]);
});

Deno.test("deleteRow: out of bounds", () => {
  const data = [
    ["a", "b"],
  ];
  const result = deleteRow(data, 5);
  assertEquals(result, data);
});

Deno.test("insertColumn: at beginning", () => {
  const data = [
    ["a", "b"],
    ["1", "2"],
  ];
  const result = insertColumn(data, 0);
  assertEquals(result, [
    ["", "a", "b"],
    ["", "1", "2"],
  ]);
});

Deno.test("insertColumn: in middle", () => {
  const data = [
    ["a", "b", "c"],
    ["1", "2", "3"],
  ];
  const result = insertColumn(data, 1);
  assertEquals(result, [
    ["a", "", "b", "c"],
    ["1", "", "2", "3"],
  ]);
});

Deno.test("deleteColumn: first column", () => {
  const data = [
    ["a", "b", "c"],
    ["1", "2", "3"],
  ];
  const result = deleteColumn(data, 0);
  assertEquals(result, [
    ["b", "c"],
    ["2", "3"],
  ]);
});

Deno.test("deleteColumn: middle column", () => {
  const data = [
    ["a", "b", "c"],
    ["1", "2", "3"],
  ];
  const result = deleteColumn(data, 1);
  assertEquals(result, [
    ["a", "c"],
    ["1", "3"],
  ]);
});

Deno.test("deleteColumn: out of bounds", () => {
  const data = [
    ["a", "b"],
  ];
  const result = deleteColumn(data, 5);
  assertEquals(result, data);
});

Deno.test("applyEdit: updateCell", () => {
  const data = [["a", "b"]];
  const result = applyEdit(data, {
    type: "updateCell",
    row: 0,
    col: 0,
    value: "X",
  });
  assertEquals(result, [["X", "b"]]);
});

Deno.test("applyEdit: insertRow", () => {
  const data = [["a", "b"]];
  const result = applyEdit(data, {
    type: "insertRow",
    row: 0,
    values: ["x", "y"],
  });
  assertEquals(result, [["x", "y"], ["a", "b"]]);
});

Deno.test("applyEdit: deleteRow", () => {
  const data = [["a", "b"], ["1", "2"]];
  const result = applyEdit(data, { type: "deleteRow", row: 0 });
  assertEquals(result, [["1", "2"]]);
});

Deno.test("applyEdit: insertColumn", () => {
  const data = [["a", "b"]];
  const result = applyEdit(data, { type: "insertColumn", col: 0 });
  assertEquals(result, [["", "a", "b"]]);
});

Deno.test("applyEdit: deleteColumn", () => {
  const data = [["a", "b", "c"]];
  const result = applyEdit(data, { type: "deleteColumn", col: 1 });
  assertEquals(result, [["a", "c"]]);
});
