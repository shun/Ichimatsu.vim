// Writer for ichimatsu.vim

import type { CsvData } from "./types.ts";

/**
 * Serialize CSV data to string
 */
export function serializeData(data: CsvData, delimiter: string): string {
  return data
    .map((row) => row.join(delimiter))
    .join("\n");
}

/**
 * Write CSV data to file
 */
export async function writeFile(
  filepath: string,
  data: CsvData,
  delimiter: string,
): Promise<void> {
  const content = serializeData(data, delimiter);
  await Deno.writeTextFile(filepath, content + "\n");
}
