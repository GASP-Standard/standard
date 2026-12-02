import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// The entry in the official MCP Registry (registry.modelcontextprotocol.io) is
// published from server.json. Nothing checked that file before 2026-12-02: its
// name sat under a domain nobody had proved (dev.gasp) and its version had
// drifted from package.json before. The registry compares the server name with
// `mcpName` in the npm tarball, so the two files have to move together.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const server = JSON.parse(readFileSync(join(ROOT, "server.json"), "utf8"));

// npm holds 1.26.0 under the retired name, so the registry would refuse a
// packages entry for it. From the next version the entry lists the package.
const LAST_RELEASE_UNDER_OLD_NAME = "1.26.0";

describe("MCP Registry entry (server.json)", () => {
  it("is named in the GitHub organisation's namespace, as package.json is", () => {
    expect(server.name).toBe("io.github.GASP-Standard/gasp-standard-mcp");
    expect(pkg.mcpName).toBe(server.name);
  });

  it("carries the version of the package", () => {
    expect(server.version).toBe(pkg.version);
  });

  it("stays inside the registry's limits", () => {
    expect(server.$schema).toBe("https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json");
    expect(server.name).toMatch(/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
    expect(server.description.length).toBeGreaterThan(0);
    expect(server.description.length).toBeLessThanOrEqual(100);
    expect(server.title).toBe("GASP Standard");
  });

  it("names the hosted endpoint and the public repository", () => {
    expect(server.remotes).toEqual([{ type: "streamable-http", url: "https://mcp.gaspwiki.com/mcp" }]);
    expect(server.repository).toEqual({
      url: "https://github.com/GASP-Standard/standard",
      source: "github",
      subfolder: "gasp-wiki-mcp",
    });
    expect(server.websiteUrl).toBe("https://gaspwiki.com/v1/tools");
  });

  it("lists the npm package from the first release that carries the name", () => {
    if (pkg.version === LAST_RELEASE_UNDER_OLD_NAME) {
      expect(server.packages).toBeUndefined();
      return;
    }
    expect(server.packages).toEqual([
      {
        registryType: "npm",
        identifier: pkg.name,
        version: pkg.version,
        runtimeHint: "npx",
        transport: { type: "stdio" },
      },
    ]);
  });

  it("stays out of the npm tarball", () => {
    expect(pkg.files.some((f: string) => f.includes("server.json"))).toBe(false);
  });
});

// The workflow that publishes the entry lives in mirror/ and runs in the public
// repository. A tree holding only standard/ and gasp-wiki-mcp/ has neither file.
const MIRROR = join(ROOT, "..", "mirror", "publish-mcp-registry.yml");
const MIRROR_WORKFLOW = join(ROOT, "..", ".github", "workflows", "mirror.yml");

describe.skipIf(!existsSync(MIRROR) || !existsSync(MIRROR_WORKFLOW))("MCP Registry workflow", () => {
  it("reaches the public repository", () => {
    const mirror = readFileSync(MIRROR_WORKFLOW, "utf8");
    expect(mirror).toContain("cp mirror/publish-mcp-registry.yml /tmp/public/.github/workflows/publish-mcp-registry.yml");
  });

  it("runs by hand only, from the package directory, on a pinned and verified publisher", () => {
    const text = readFileSync(MIRROR, "utf8");
    const triggers = text.slice(text.indexOf("\non:"), text.indexOf("\npermissions:"));
    expect(triggers.replace(/\s+/g, " ").trim()).toBe("on: workflow_dispatch:");
    expect(text).toContain("working-directory: gasp-wiki-mcp");
    expect(text).toMatch(/MCP_PUBLISHER_VERSION: v\d+\.\d+\.\d+\n/);
    expect(text).toContain("cosign verify-blob");
    expect(text).not.toContain("releases/latest");
    expect(text).toContain("id-token: write");
    expect(text).not.toMatch(/secrets\./);
  });
});

// Glama reads glama.json from the root of the public repository to let a
// maintainer of an organisation's server claim its listing.
const GLAMA = join(ROOT, "..", "mirror", "glama.json");

describe.skipIf(!existsSync(GLAMA) || !existsSync(MIRROR_WORKFLOW))("Glama claim file", () => {
  it("reaches the root of the public repository and names a maintainer", () => {
    const mirror = readFileSync(MIRROR_WORKFLOW, "utf8");
    expect(mirror).toContain("cp mirror/glama.json /tmp/public/glama.json");
    const claim = JSON.parse(readFileSync(GLAMA, "utf8"));
    expect(claim.$schema).toBe("https://glama.ai/mcp/schemas/server.json");
    expect(claim.maintainers.length).toBeGreaterThan(0);
    for (const login of claim.maintainers) expect(login).toMatch(/^[A-Za-z0-9-]+$/);
  });
});
