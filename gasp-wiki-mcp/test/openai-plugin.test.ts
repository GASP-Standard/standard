import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { TOOL_TITLES } from "../src/server.js";

// The package OpenAI's plugin portal takes (openai-plugin/README.md). The
// portal rejects a field past its limit and review rejects a listing whose
// wording promotes or compares, so the limits and the wording are held here,
// with the version and the endpoint held to package.json and server.json.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => JSON.parse(readFileSync(join(ROOT, file), "utf8"));
const pkg = read("package.json");
const server = read("server.json");
const plugin = read("openai-plugin/plugin.json");
const mcp = read("openai-plugin/mcp.json");
const openai = plugin.extensions["com.openai"];
const ui = openai.interface;

const strings = (v: unknown): string[] =>
  typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];

describe("the ChatGPT plugin package (openai-plugin/)", () => {
  it("carries the version of the package", () => {
    expect(plugin.version).toBe(pkg.version);
  });

  it("is named inside the portal's limits", () => {
    expect(plugin.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(plugin.name.length).toBeLessThanOrEqual(64);
    expect(plugin.description.length).toBeLessThanOrEqual(4000);
    expect(plugin.keywords.length).toBeLessThanOrEqual(25);
    expect(ui.displayName).toBe("GASP Standard");
    expect(ui.displayName.length).toBeLessThanOrEqual(30);
    expect(ui.shortDescription.length).toBeLessThanOrEqual(30);
    expect(ui.longDescription.length).toBeLessThanOrEqual(4000);
    expect(ui.developerName.length).toBeLessThanOrEqual(80);
    expect(ui.developerName).toBe(pkg.author);
  });

  it("links four pages of the standard's site, each with its slash", () => {
    expect(ui.websiteURL).toBe("https://gaspwiki.com/");
    expect(ui.supportURL).toBe("https://gaspwiki.com/support/");
    expect(ui.privacyPolicyURL).toBe("https://gaspwiki.com/privacy/");
    expect(ui.termsOfServiceURL).toBe("https://gaspwiki.com/terms/");
  });

  it("offers at most three starter prompts of 128 characters or fewer", () => {
    expect(ui.defaultPrompt.length).toBeGreaterThan(0);
    expect(ui.defaultPrompt.length).toBeLessThanOrEqual(3);
    expect(new Set(ui.defaultPrompt).size).toBe(ui.defaultPrompt.length);
    for (const p of ui.defaultPrompt) expect(p.length).toBeLessThanOrEqual(128);
  });

  it("ships a square icon of 48px or more", () => {
    for (const key of ["logo", "composerIcon"]) {
      expect(ui[key]).toMatch(/^\.\/assets\//);
      const file = join(ROOT, "openai-plugin", ui[key]);
      expect(existsSync(file)).toBe(true);
      const png = readFileSync(file);
      expect(png.subarray(1, 4).toString("latin1")).toBe("PNG");
      const width = png.readUInt32BE(16);
      expect(width).toBe(png.readUInt32BE(20));
      expect(width).toBeGreaterThanOrEqual(48);
      expect(width).toBeLessThanOrEqual(4096);
      expect(png.length).toBeLessThanOrEqual(5 * 1024 * 1024);
    }
  });

  it("names the hosted endpoint, with no sign-in", () => {
    const servers = Object.values(mcp.mcpServers) as { type: string; url: string; extensions: Record<string, { auth: { type: string } }> }[];
    expect(servers).toHaveLength(1);
    expect(servers[0].type).toBe(server.remotes[0].type);
    expect(servers[0].url).toBe(server.remotes[0].url);
    expect(servers[0].extensions["com.openai"].auth).toEqual({ type: "none" });
  });

  it("gives review five cases the tools answer and three they leave alone", () => {
    const { positive, negative } = openai.review.test_cases;
    expect(positive).toHaveLength(5);
    expect(negative).toHaveLength(3);
    for (const c of positive) {
      expect(c.description && c.prompt && c.expected_behavior).toBeTruthy();
      const tools = (c.tools_triggered as string).split(",").map((t) => t.trim());
      expect(tools.length).toBeGreaterThan(0);
      for (const t of tools) expect(Object.keys(TOOL_TITLES)).toContain(t);
    }
    for (const c of negative) {
      expect(c.description && c.prompt).toBeTruthy();
      expect(c.tools_triggered).toBeUndefined();
    }
    expect(openai.review.commerce).toBe(false);
    expect(openai.publication.release_notes.length).toBeGreaterThan(0);
  });

  it("describes the server plainly: no promotion, no comparison, no pricing", () => {
    // OpenAI's plugin guidelines 1.3 and 6.1. The other listings open on
    // "definitive"; this one must not (DECISIONS.md 2026-12-13).
    const banned = /\b(definitive|authoritative|official|best|leading|free|pricing|discount)\b/i;
    for (const text of [plugin.description, ui.shortDescription, ui.longDescription, ...ui.defaultPrompt]) {
      expect(text).not.toMatch(banned);
    }
    expect(ui.displayName).not.toMatch(/mcp|plugin/i);
  });

  it("follows the writing style", () => {
    for (const text of strings(plugin)) {
      expect(text).not.toMatch(/[–—]/);
      expect(text).not.toMatch(/, and /);
      expect(text).not.toMatch(/koinedata/i);
    }
  });
});
