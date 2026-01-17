// Utility functions for ichimatsu.vim

/**
 * Calculate mean of numbers
 */
export function mean(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  return numbers.reduce((a, b) => a + b, 0) / numbers.length;
}

/**
 * Calculate standard deviation
 */
export function stdDev(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  const avg = mean(numbers);
  const variance = numbers
    .map((n) => Math.pow(n - avg, 2))
    .reduce((a, b) => a + b, 0) / numbers.length;
  return Math.sqrt(variance);
}

/**
 * Count occurrences of substring in string
 */
export function countOccurrences(str: string, substr: string): number {
  if (substr.length === 0) return 0;
  let count = 0;
  let pos = 0;
  while ((pos = str.indexOf(substr, pos)) !== -1) {
    count++;
    pos += substr.length;
  }
  return count;
}

/**
 * Pad string to specified width
 */
export function padString(
  str: string,
  width: number,
  align: "left" | "right" | "center" = "left",
): string {
  const currentWidth = displayWidth(str);
  if (currentWidth >= width) return str;
  const padding = width - currentWidth;

  switch (align) {
    case "left":
      return str + " ".repeat(padding);
    case "right":
      return " ".repeat(padding) + str;
    case "center": {
      const leftPad = Math.floor(padding / 2);
      const rightPad = padding - leftPad;
      return " ".repeat(leftPad) + str + " ".repeat(rightPad);
    }
  }
}

/**
 * Clamp number between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Check if string is empty or whitespace only
 */
export function isBlank(str: string): boolean {
  return str.trim().length === 0;
}

/**
 * Get max value from array
 */
export function max(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  return Math.max(...numbers);
}

/**
 * Get display width of string (handles multi-byte characters)
 */
export function displayWidth(str: string): number {
  let width = 0;
  for (const char of str) {
    const code = char.charCodeAt(0);
    // Full-width characters (CJK, etc.)
    if (
      (code >= 0x1100 && code <= 0x115F) || // Hangul Jamo
      (code >= 0x2E80 && code <= 0x9FFF) || // CJK
      (code >= 0xAC00 && code <= 0xD7A3) || // Hangul Syllables
      (code >= 0xF900 && code <= 0xFAFF) || // CJK Compatibility
      (code >= 0xFE10 && code <= 0xFE19) || // Vertical forms
      (code >= 0xFE30 && code <= 0xFE6F) || // CJK Compatibility Forms
      (code >= 0xFF00 && code <= 0xFF60) || // Fullwidth Forms
      (code >= 0xFFE0 && code <= 0xFFE6) || // Fullwidth Forms
      (code >= 0x20000 && code <= 0x2FFFD) || // CJK Extension
      (code >= 0x30000 && code <= 0x3FFFD) // CJK Extension
    ) {
      width += 2;
    } else {
      width += 1;
    }
  }
  return width;
}
