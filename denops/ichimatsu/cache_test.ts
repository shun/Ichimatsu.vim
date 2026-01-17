import { assertEquals } from "@std/assert";
import {
  cacheClear,
  cacheGet,
  cacheSet,
  createCache,
  createRangeKey,
} from "./cache.ts";

Deno.test("createCache: creates empty cache", () => {
  const cache = createCache<string>();
  assertEquals(cache.data.size, 0);
  assertEquals(cache.maxSize, 100);
  assertEquals(cache.ttl, 60000);
});

Deno.test("createCache: custom size and ttl", () => {
  const cache = createCache<string>(50, 30000);
  assertEquals(cache.maxSize, 50);
  assertEquals(cache.ttl, 30000);
});

Deno.test("cacheGet: returns undefined for missing key", () => {
  const cache = createCache<string>();
  const result = cacheGet(cache, "missing");
  assertEquals(result, undefined);
});

Deno.test("cacheSet and cacheGet: stores and retrieves value", () => {
  const cache = createCache<string>();
  cacheSet(cache, "key1", "value1");
  const result = cacheGet(cache, "key1");
  assertEquals(result, "value1");
});

Deno.test("cacheSet: overwrites existing key", () => {
  const cache = createCache<string>();
  cacheSet(cache, "key1", "value1");
  cacheSet(cache, "key1", "value2");
  const result = cacheGet(cache, "key1");
  assertEquals(result, "value2");
});

Deno.test("cacheSet: evicts oldest when at capacity", () => {
  const cache = createCache<string>(2);
  cacheSet(cache, "key1", "value1");
  cacheSet(cache, "key2", "value2");
  cacheSet(cache, "key3", "value3"); // Should evict key1

  assertEquals(cacheGet(cache, "key1"), undefined);
  assertEquals(cacheGet(cache, "key2"), "value2");
  assertEquals(cacheGet(cache, "key3"), "value3");
});

Deno.test("cacheGet: returns undefined for expired entry", async () => {
  const cache = createCache<string>(100, 50); // 50ms TTL
  cacheSet(cache, "key1", "value1");

  // Wait for expiration
  await new Promise((resolve) => setTimeout(resolve, 100));

  const result = cacheGet(cache, "key1");
  assertEquals(result, undefined);
});

Deno.test("cacheClear: removes all entries", () => {
  const cache = createCache<string>();
  cacheSet(cache, "key1", "value1");
  cacheSet(cache, "key2", "value2");

  cacheClear(cache);

  assertEquals(cache.data.size, 0);
  assertEquals(cacheGet(cache, "key1"), undefined);
  assertEquals(cacheGet(cache, "key2"), undefined);
});

Deno.test("createRangeKey: creates consistent key", () => {
  const key1 = createRangeKey(0, 10, ",");
  const key2 = createRangeKey(0, 10, ",");
  assertEquals(key1, key2);
  assertEquals(key1, "0-10-,");
});

Deno.test("createRangeKey: different ranges create different keys", () => {
  const key1 = createRangeKey(0, 10, ",");
  const key2 = createRangeKey(10, 20, ",");
  assertEquals(key1 !== key2, true);
});

Deno.test("createRangeKey: different delimiters create different keys", () => {
  const key1 = createRangeKey(0, 10, ",");
  const key2 = createRangeKey(0, 10, "\t");
  assertEquals(key1 !== key2, true);
});

Deno.test("cache: works with complex types", () => {
  const cache = createCache<string[][]>();
  const data = [["a", "b"], ["1", "2"]];

  cacheSet(cache, "data1", data);
  const result = cacheGet(cache, "data1");

  assertEquals(result, data);
});
