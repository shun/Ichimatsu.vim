// Integration test for ichimatsu.vim

import { assertEquals } from "@std/assert";
import { closeFile, openFile, readLines } from "./buffer.ts";
import { parse } from "./parser.ts";
import { renderTable } from "./renderer.ts";

Deno.test("integration: full workflow", async () => {
  const testFile = "/tmp/ichimatsu_integration_test.csv";
  const testData = [
    "name,age,city",
    "Alice,30,Tokyo",
    "Bob,25,Osaka",
    "Charlie,35,Kyoto",
  ];

  // Create test file
  await Deno.writeTextFile(testFile, testData.join("\n") + "\n");

  try {
    // 1. Open file
    const state = await openFile(testFile);
    assertEquals(state.totalLines, 4);

    // 2. Read lines
    const readResult = await readLines(state, 0, 4);
    assertEquals(readResult.lines.length, 4);

    // 3. Parse
    const parseResult = parse(readResult.lines);
    assertEquals(parseResult.delimiter, ",");
    assertEquals(parseResult.data.length, 4);
    assertEquals(parseResult.data[0], ["name", "age", "city"]);

    // 4. Render
    const renderResult = renderTable(parseResult.data);
    assertEquals(renderResult.lines.length, 4);
    assertEquals(renderResult.columnWidths, [7, 3, 5]);

    // Verify formatted output
    const firstLine = renderResult.lines[0];
    assertEquals(firstLine.includes("name"), true);
    assertEquals(firstLine.includes("age"), true);
    assertEquals(firstLine.includes("city"), true);

    // 5. Close
    closeFile(state);

    console.log("✅ Integration test passed!");
    console.log("\nFormatted output:");
    renderResult.lines.forEach((line) => console.log(line));
  } finally {
    await Deno.remove(testFile);
  }
});

Deno.test("integration: large file with virtual scrolling", async () => {
  const testFile = "/tmp/ichimatsu_large_test.csv";

  // Create large file (1000 lines)
  const lines = ["id,name,value"];
  for (let i = 1; i <= 1000; i++) {
    lines.push(`${i},item${i},${i * 100}`);
  }
  await Deno.writeTextFile(testFile, lines.join("\n") + "\n");

  try {
    // Open file
    const state = await openFile(testFile);
    assertEquals(state.totalLines, 1001);

    // Read only first 50 lines (virtual scrolling)
    const readResult = await readLines(state, 0, 50);
    assertEquals(readResult.lines.length, 50);

    // Parse and render
    const parseResult = parse(readResult.lines);
    const renderResult = renderTable(parseResult.data);
    assertEquals(renderResult.lines.length, 50);

    // Read middle section
    const middleResult = await readLines(state, 500, 550);
    assertEquals(middleResult.lines.length, 50);

    closeFile(state);

    console.log("✅ Large file test passed!");
    console.log(`Total lines: ${state.totalLines}`);
    console.log(
      `Memory efficient: Only loaded ${readResult.lines.length} lines at a time`,
    );
  } finally {
    await Deno.remove(testFile);
  }
});

Deno.test("integration: TSV file", async () => {
  const testFile = "/tmp/ichimatsu_tsv_test.tsv";
  const testData = [
    "name\tage\tcity",
    "Alice\t30\tTokyo",
    "Bob\t25\tOsaka",
  ];

  await Deno.writeTextFile(testFile, testData.join("\n") + "\n");

  try {
    const state = await openFile(testFile);
    const readResult = await readLines(state, 0, 3);
    const parseResult = parse(readResult.lines);

    // Should detect tab delimiter
    assertEquals(parseResult.delimiter, "\t");
    assertEquals(parseResult.data.length, 3);

    const renderResult = renderTable(parseResult.data);
    assertEquals(renderResult.lines.length, 3);

    closeFile(state);

    console.log("✅ TSV test passed!");
    console.log(`Detected delimiter: TAB`);
  } finally {
    await Deno.remove(testFile);
  }
});
