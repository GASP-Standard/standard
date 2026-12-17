// Writes build/gasp-standard-openai-plugin.zip from openai-plugin/: the package
// OpenAI's plugin portal takes (openai-plugin/README.md). Uses the system `zip`.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "openai-plugin");
const out = join(root, "build", "gasp-standard-openai-plugin.zip");
const plugin = JSON.parse(readFileSync(join(source, "plugin.json"), "utf8"));
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
if (plugin.version !== pkg.version) throw new Error(`plugin.json is ${plugin.version} and package.json is ${pkg.version}`);

mkdirSync(dirname(out), { recursive: true });
if (existsSync(out)) rmSync(out);
execFileSync("zip", ["-X", "-r", out, "plugin.json", "mcp.json", "assets"], { cwd: source, stdio: "inherit" });
console.log(`Wrote ${out}`);
if (!plugin.extensions["com.openai"].review.demo_recording_url) {
  console.log("No review.demo_recording_url yet: the portal needs it before the plugin is submitted for review.");
}
