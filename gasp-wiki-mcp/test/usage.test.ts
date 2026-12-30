/** Usage totals for the hosted server: the app name read from the User-Agent, the adding up, and the sending with its retries. */
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startHttpServer } from "../src/http.js";
import { checksVersion, type ToolCallRecord } from "../src/server.js";
import { MAX_APPS, UsageCounter, clientFromUserAgent, usageFromEnv, type UsageReport } from "../src/usage.js";

const call = (client: string | undefined, ok = true): ToolCallRecord => ({ event: "tool", tool: "search", ms: 1, ok, ...(client ? { client } : {}) });
const now = () => new Date("2026-12-30T12:00:00Z");

function counter(answers: Array<number | Error>) {
  const sent: UsageReport[] = [];
  const send = (async (_url: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)) as UsageReport);
    const a = answers.shift() ?? 200;
    if (a instanceof Error) throw a;
    return new Response(null, { status: a });
  }) as unknown as typeof fetch;
  return { usage: new UsageCounter({ key: "k", version: "1.31.0", now, send }), sent };
}

afterEach(() => { vi.restoreAllMocks(); });

describe("clientFromUserAgent", () => {
  it("reads the first product name and its version, and nothing free-form", () => {
    expect(clientFromUserAgent("Claude-User/1.0")).toBe("Claude-User/1.0");
    expect(clientFromUserAgent("openai-mcp/1.0.0 (ChatGPT)")).toBe("openai-mcp/1.0.0");
    expect(clientFromUserAgent("node")).toBe("node");
    expect(clientFromUserAgent("Mozilla/5.0 (Macintosh) Chrome/140")).toBe("browser");
    for (const ua of [undefined, "", "someone@example.com", "<script>", "a".repeat(60)]) expect(clientFromUserAgent(ua), String(ua)).toBeUndefined();
  });
});

describe("UsageCounter", () => {
  it("adds calls up by day, app and tool", async () => {
    const { usage, sent } = counter([]);
    usage.record(call("Claude-User/1.0"));
    usage.record(call("Claude-User/2.0", false));
    usage.record(call(undefined));
    await usage.flush();
    await usage.flush();
    expect(sent).toHaveLength(1);
    expect(sent[0].totals).toEqual([
      { day: "2026-12-30", app: "Claude-User", tool: "search", calls: 2, errors: 1 },
      { day: "2026-12-30", app: "unknown", tool: "search", calls: 1, errors: 0 },
    ]);
  });

  it("keeps totals that did not arrive and sends them again under the same id", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { usage, sent } = counter([new Error("down"), 503, 200, 200]);
    usage.record(call("a"));
    await usage.flush();
    usage.record(call("b"));
    await usage.flush();
    await usage.flush();
    expect(sent.map((r) => r.totals.map((t) => t.app))).toEqual([["a"], ["a"], ["a"], ["b"]]);
    expect(new Set(sent.slice(0, 3).map((r) => r.id)).size).toBe(1);
    expect(sent[3].id).not.toBe(sent[0].id);
  });

  it("counts the names past the cap together", async () => {
    const { usage, sent } = counter([]);
    for (let i = 0; i < MAX_APPS + 5; i++) usage.record(call(`app${i}`));
    await usage.flush();
    expect(sent[0].totals).toHaveLength(MAX_APPS + 1);
    expect(sent[0].totals.at(-1)).toMatchObject({ app: "other", calls: 5 });
  });

  it("is off without a key", () => {
    expect(usageFromEnv({}, "1.31.0")).toBeUndefined();
    expect(usageFromEnv({ USAGE_KEY: " " }, "1.31.0")).toBeUndefined();
    expect(usageFromEnv({ USAGE_KEY: "k" }, "1.31.0")).toBeInstanceOf(UsageCounter);
  });
});

describe("the hosted server", () => {
  it("records the app from the User-Agent on a call with no handshake", async () => {
    const records: ToolCallRecord[] = [];
    const server = startHttpServer({ port: 0, host: "127.0.0.1", onToolCall: (r) => records.push(r) });
    try {
      await new Promise<void>((r) => (server.listening ? r() : server.once("listening", () => r())));
      const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/mcp`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "Claude-User/1.0" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "lookup_metric", arguments: { name: "MRR" } } }),
      });
      expect(res.status).toBe(200);
      await res.text();
      expect(records.map((r) => [r.tool, r.client])).toEqual([["lookup_metric", "Claude-User/1.0"]]);
    } finally {
      server.close();
    }
  });
});

describe("the version check", () => {
  it("runs at start, and not in a build, a test or when turned off", () => {
    expect(checksVersion({})).toBe(true);
    for (const env of [{ CI: "true" }, { VITEST: "true" }, { GASP_VERSION_CHECK: "off" }]) expect(checksVersion(env)).toBe(false);
  });
});
