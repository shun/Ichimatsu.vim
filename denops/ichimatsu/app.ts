// Main entry point for ichimatsu.vim

import type { Denops, Entrypoint } from "@denops/std";
import { closeFile, getVisibleLines, openFile } from "./buffer.ts";
import { parse } from "./parser.ts";
import { renderTable } from "./renderer.ts";
import type { BufferState, CsvData } from "./types.ts";
import * as logger from "./logger.ts";
import { createCache, cacheGet, cacheSet, createRangeKey } from "./cache.ts";

const parseCache = createCache<{ data: CsvData; delimiter: string }>(200, 300000);

async function prefetchRange(
  state: BufferState,
  startLine: number,
  endLine: number,
  delimiter: string,
): Promise<void> {
  const key = createRangeKey(startLine, endLine, delimiter);
  if (cacheGet(parseCache, key)) return;

  try {
    const result = await getVisibleLines(state, {
      topline: startLine,
      botline: endLine,
      height: endLine - startLine + 1,
    });
    const parseResult = parse(result.lines, { delimiter });
    cacheSet(parseCache, key, { data: parseResult.data, delimiter });
    logger.debug("Prefetched range", { startLine, endLine });
  } catch (e) {
    logger.debug("Prefetch failed", { error: String(e) });
  }
}

// State management
const bufferStates = new Map<number, BufferState>();

export const main: Entrypoint = (denops: Denops) => {
  denops.dispatcher = {
    /**
     * Initialize plugin with config
     */
    init(config: unknown): void {
      const cfg = config as Record<string, unknown>;

      // Set log file if provided
      if (cfg.logFile && typeof cfg.logFile === "string") {
        logger.setLogFile(cfg.logFile);
        logger.info("ichimatsu.vim initialized", { config: cfg });
      }
    },

    /**
     * Enable CSV view for buffer
     */
    async enable(
      bufnr: unknown,
      filepath: unknown,
    ): Promise<{ lines: string[]; totalLines: number }> {
      const bufNum = bufnr as number;
      const path = filepath as string;

      logger.info("Enable CSV view", { bufnr: bufNum, filepath: path });

      try {
        // Open file and build index
        logger.debug("Opening file", { path });
        const state = await openFile(path);
        logger.debug("File opened", {
          totalLines: state.totalLines,
          fileSize: state.fileSize,
        });
        bufferStates.set(bufNum, state);

        // Get visible lines
        const winId = await denops.call("win_getid") as number;
        const winInfo = await denops.call("getwininfo", winId) as Array<{
          topline?: number;
          botline?: number;
          height?: number;
        }>;
        const topline = winInfo[0]?.topline ?? 1;
        const botline = winInfo[0]?.botline ?? 50;
        const height = winInfo[0]?.height ?? 50;

        logger.debug("Window info", { topline, botline, height });

        const result = await getVisibleLines(state, {
          topline,
          botline,
          height,
        });

        logger.debug("Read lines", { count: result.lines.length });

        // Parse and render
        const parseResult = parse(result.lines);
        logger.debug("Parsed data", {
          delimiter: parseResult.delimiter,
          rows: parseResult.data.length,
          warnings: parseResult.warnings,
        });

        state.delimiter = parseResult.delimiter;
        bufferStates.set(bufNum, state);

        const renderResult = renderTable(parseResult.data);
        logger.debug("Rendered table", {
          lines: renderResult.lines.length,
          columnWidths: renderResult.columnWidths,
        });

        const prefetchSize = 100;
        Promise.all([
          prefetchRange(state, Math.max(1, topline - prefetchSize), topline - 1, parseResult.delimiter),
          prefetchRange(state, botline + 1, Math.min(state.totalLines, botline + prefetchSize), parseResult.delimiter),
        ]).catch(() => {});

        logger.info("CSV view enabled successfully");
        return {
          lines: renderResult.lines,
          totalLines: state.totalLines,
        };
      } catch (e) {
        logger.error("Failed to enable CSV view", { error: String(e) });
        throw new Error(`Failed to enable CSV view: ${e}`);
      }
    },

    /**
     * Disable CSV view for buffer
     */
    disable(bufnr: unknown): void {
      const bufNum = bufnr as number;
      logger.info("Disable CSV view", { bufnr: bufNum });

      const state = bufferStates.get(bufNum);

      if (state) {
        closeFile(state);
        bufferStates.delete(bufNum);
        logger.debug("Buffer state cleaned up");
      }
    },

    /**
     * Redraw CSV view
     */
    async redraw(bufnr: unknown): Promise<string[]> {
      const bufNum = bufnr as number;
      logger.debug("Redraw CSV view", { bufnr: bufNum });

      const state = bufferStates.get(bufNum);

      if (!state) {
        logger.error("CSV view not enabled for buffer", { bufnr: bufNum });
        throw new Error("CSV view not enabled for this buffer");
      }

      try {
        // Get visible lines
        const winId = await denops.call("win_getid") as number;
        const winInfo = await denops.call("getwininfo", winId) as Array<{
          topline?: number;
          botline?: number;
          height?: number;
        }>;
        const topline = winInfo[0]?.topline ?? 1;
        const botline = winInfo[0]?.botline ?? 50;
        const height = winInfo[0]?.height ?? 50;

        logger.debug("Redraw window info", { topline, botline, height });

        const result = await getVisibleLines(state, {
          topline,
          botline,
          height,
        });

        logger.debug("Redraw read lines", { count: result.lines.length });

        // Parse and render
        const parseResult = parse(result.lines);
        const renderResult = renderTable(parseResult.data);

        logger.debug("Redraw complete", { lines: renderResult.lines.length });
        return renderResult.lines;
      } catch (e) {
        logger.error("Failed to redraw CSV view", { error: String(e) });
        throw new Error(`Failed to redraw CSV view: ${e}`);
      }
    },

    /**
     * Redraw specific range
     */
    async redrawRange(
      bufnr: unknown,
      topline: unknown,
      botline: unknown,
    ): Promise<{ lines: string[]; startLine: number }> {
      const bufNum = bufnr as number;
      const top = topline as number;
      const bot = botline as number;

      const state = bufferStates.get(bufNum);
      if (!state) {
        throw new Error("CSV view not enabled for this buffer");
      }

      const delimiter = state.delimiter || ",";
      const key = createRangeKey(top, bot, delimiter);
      const cached = cacheGet(parseCache, key);

      if (cached) {
        const renderResult = renderTable(cached.data);
        const prefetchSize = 100;
        Promise.all([
          prefetchRange(state, Math.max(1, top - prefetchSize), top - 1, delimiter),
          prefetchRange(state, bot + 1, Math.min(state.totalLines, bot + prefetchSize), delimiter),
        ]).catch(() => {});
        return { lines: renderResult.lines, startLine: top };
      }

      const result = await getVisibleLines(state, {
        topline: top,
        botline: bot,
        height: bot - top + 1,
      });

      const parseResult = parse(result.lines, { delimiter });
      cacheSet(parseCache, key, { data: parseResult.data, delimiter: parseResult.delimiter });
      const renderResult = renderTable(parseResult.data);

      const prefetchSize = 100;
      Promise.all([
        prefetchRange(state, Math.max(1, top - prefetchSize), top - 1, parseResult.delimiter),
        prefetchRange(state, bot + 1, Math.min(state.totalLines, bot + prefetchSize), parseResult.delimiter),
      ]).catch(() => {});

      return { lines: renderResult.lines, startLine: top };
    },

    /**
     * Get buffer info
     */
    info(bufnr: unknown): Record<string, unknown> {
      const bufNum = bufnr as number;
      const state = bufferStates.get(bufNum);

      if (!state) {
        return { enabled: false };
      }

      return {
        enabled: true,
        filepath: state.filepath,
        totalLines: state.totalLines,
        fileSize: state.fileSize,
        encoding: state.encoding,
      };
    },

    /**
     * Get log file path
     */
    debugGetLogFile(): string | null {
      return logger.getLogFile();
    },
  };
};
