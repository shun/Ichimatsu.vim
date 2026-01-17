import { assertEquals } from "@std/assert";
import {
  clamp,
  countOccurrences,
  displayWidth,
  isBlank,
  max,
  mean,
  padString,
  stdDev,
} from "../ichimatsu/utils.ts";

Deno.test("mean: empty array", () => {
  assertEquals(mean([]), 0);
});

Deno.test("mean: single value", () => {
  assertEquals(mean([5]), 5);
});

Deno.test("mean: multiple values", () => {
  assertEquals(mean([1, 2, 3, 4, 5]), 3);
});

Deno.test("stdDev: empty array", () => {
  assertEquals(stdDev([]), 0);
});

Deno.test("stdDev: identical values", () => {
  assertEquals(stdDev([5, 5, 5]), 0);
});

Deno.test("stdDev: different values", () => {
  const result = stdDev([2, 4, 4, 4, 5, 5, 7, 9]);
  assertEquals(Math.round(result * 100) / 100, 2);
});

Deno.test("countOccurrences: no match", () => {
  assertEquals(countOccurrences("hello", "x"), 0);
});

Deno.test("countOccurrences: single match", () => {
  assertEquals(countOccurrences("hello", "l"), 2);
});

Deno.test("countOccurrences: multiple matches", () => {
  assertEquals(countOccurrences("a,b,c,d", ","), 3);
});

Deno.test("countOccurrences: empty substring", () => {
  assertEquals(countOccurrences("hello", ""), 0);
});

Deno.test("padString: left align", () => {
  assertEquals(padString("abc", 5, "left"), "abc  ");
});

Deno.test("padString: right align", () => {
  assertEquals(padString("abc", 5, "right"), "  abc");
});

Deno.test("padString: center align", () => {
  assertEquals(padString("abc", 5, "center"), " abc ");
});

Deno.test("padString: no padding needed", () => {
  assertEquals(padString("abcde", 5, "left"), "abcde");
});

Deno.test("padString: string too long", () => {
  assertEquals(padString("abcdef", 5, "left"), "abcdef");
});

Deno.test("clamp: within range", () => {
  assertEquals(clamp(5, 0, 10), 5);
});

Deno.test("clamp: below min", () => {
  assertEquals(clamp(-5, 0, 10), 0);
});

Deno.test("clamp: above max", () => {
  assertEquals(clamp(15, 0, 10), 10);
});

Deno.test("isBlank: empty string", () => {
  assertEquals(isBlank(""), true);
});

Deno.test("isBlank: whitespace only", () => {
  assertEquals(isBlank("   "), true);
});

Deno.test("isBlank: non-blank", () => {
  assertEquals(isBlank("hello"), false);
});

Deno.test("max: empty array", () => {
  assertEquals(max([]), 0);
});

Deno.test("max: single value", () => {
  assertEquals(max([5]), 5);
});

Deno.test("max: multiple values", () => {
  assertEquals(max([1, 5, 3, 9, 2]), 9);
});

Deno.test("displayWidth: ascii", () => {
  assertEquals(displayWidth("hello"), 5);
});

Deno.test("displayWidth: empty", () => {
  assertEquals(displayWidth(""), 0);
});
