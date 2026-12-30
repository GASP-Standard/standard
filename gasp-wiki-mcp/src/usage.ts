/**
 * Usage totals for the hosted server: tool calls by day, app and tool, sent to
 * gaspwiki.com every hour and at shutdown so a deployment loses none of them.
 * On only when `USAGE_KEY` is set, so a copy someone else hosts reports
 * nothing; `USAGE_URL` changes where the totals go. Arguments, results and
 * addresses never reach this file.
 */
import { randomUUID } from "node:crypto";
import type { ToolCallRecord } from "./server.js";

export const DEFAULT_USAGE_URL = "https://gaspwiki.com/api/usage";
const HOUR = 3_600_000;
/** Distinct app names in one report; the names past it are counted together as "other", so made-up names cannot fill the table. */
export const MAX_APPS = 40;

/**
 * The app behind a request, from its `User-Agent`: the first product name, with
 * its version when it has one. The endpoint is stateless, so the name a client
 * gives in its initialize handshake arrives on a different request from the call.
 */
export function clientFromUserAgent(userAgent: string | undefined): string | undefined {
  const m = /^([A-Za-z][A-Za-z0-9._-]{0,39})(?:\/([0-9][0-9A-Za-z.-]{0,19}))?(?=[\s;(,]|$)/.exec(userAgent?.trim() ?? "");
  if (!m) return undefined;
  if (m[1] === "Mozilla") return "browser";
  return m[2] ? `${m[1]}/${m[2]}` : m[1];
}

export interface UsageTotal {
  day: string;
  app: string;
  tool: string;
  calls: number;
  errors: number;
}
export interface UsageReport {
  /** The same on every attempt to send these totals, so one that arrived without an answer is not added twice. */
  id: string;
  version: string;
  totals: UsageTotal[];
}

export interface UsageCounterOptions {
  key: string;
  version: string;
  url?: string;
  now?: () => Date;
  send?: typeof fetch;
}

export class UsageCounter {
  private totals = new Map<string, UsageTotal>();
  private unsent?: UsageReport;
  private sending?: Promise<void>;
  private timer?: NodeJS.Timeout;
  constructor(private readonly options: UsageCounterOptions) {}

  record(call: ToolCallRecord): void {
    const day = (this.options.now?.() ?? new Date()).toISOString().slice(0, 10);
    let app = call.client?.split("/")[0] || "unknown";
    const apps = new Set([...this.totals.values()].map((t) => t.app));
    if (!apps.has(app) && apps.size >= MAX_APPS) app = "other";
    const key = `${day} ${app} ${call.tool}`;
    const total = this.totals.get(key) ?? { day, app, tool: call.tool, calls: 0, errors: 0 };
    total.calls++;
    if (!call.ok) total.errors++;
    this.totals.set(key, total);
  }

  /** Sends what has been counted. Totals that do not arrive are kept for the next attempt. */
  flush(): Promise<void> {
    this.sending ??= this.sendAll().finally(() => { this.sending = undefined; });
    return this.sending;
  }

  private async sendAll(): Promise<void> {
    if (this.unsent && !(await this.post(this.unsent))) return;
    this.unsent = undefined;
    if (!this.totals.size) return;
    this.unsent = { id: randomUUID(), version: this.options.version, totals: [...this.totals.values()] };
    this.totals = new Map();
    if (await this.post(this.unsent)) this.unsent = undefined;
  }

  private async post(report: UsageReport): Promise<boolean> {
    try {
      const res = await (this.options.send ?? fetch)(this.options.url ?? DEFAULT_USAGE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.options.key}`, "User-Agent": `gasp-standard-mcp-http/${this.options.version}` },
        body: JSON.stringify(report),
        signal: AbortSignal.timeout(5_000),
      });
      if (res.ok) return true;
      console.error(`[gasp-standard-mcp-http] usage totals not accepted: HTTP ${res.status}`);
    } catch (err) {
      console.error(`[gasp-standard-mcp-http] usage totals not sent: ${err instanceof Error ? err.name : "error"}`);
    }
    return false;
  }

  start(every = HOUR): void {
    this.timer = setInterval(() => void this.flush(), every);
    this.timer.unref();
  }

  async stop(): Promise<void> {
    clearInterval(this.timer);
    await this.flush();
  }
}

/** The counter from the environment, or undefined when `USAGE_KEY` is unset. */
export function usageFromEnv(env: NodeJS.ProcessEnv, version: string): UsageCounter | undefined {
  const key = env.USAGE_KEY?.trim();
  return key ? new UsageCounter({ key, version, url: env.USAGE_URL?.trim() || undefined }) : undefined;
}
