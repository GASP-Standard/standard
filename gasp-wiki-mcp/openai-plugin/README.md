# The ChatGPT plugin package

OpenAI lists a remote MCP server in the directory ChatGPT and Codex share as a plugin: a ZIP that names the server and carries the listing's text, icon and review cases. This directory is that package for the hosted GASP Standard server at `https://mcp.gaspwiki.com/mcp`. It is outside the npm tarball.

- `plugin.json`: the listing (name, descriptions, the four public URLs, the starter prompts), the review cases (five the tools should answer, three they should leave alone) and the release notes. Its `version` is the package's.
- `mcp.json`: the one server, Streamable HTTP with no sign-in.
- `assets/logo.png`: the 512px icon, a copy of the site's.

`npm run openai-plugin` writes `build/gasp-standard-openai-plugin.zip`. `test/openai-plugin.test.ts` holds the files to OpenAI's limits, to `package.json` and to `server.json`.

## Submitting (the maintainer's steps)

1. Verify the developer identity at `https://platform.openai.com/settings/organization/general`.
2. Record a walkthrough of the five positive cases in ChatGPT and put its link in `review.demo_recording_url` in `plugin.json`. Review requires it.
3. `npm run openai-plugin`, then upload the ZIP at `https://platform.openai.com/plugins`.
4. Connect the MCP server. The portal issues a domain verification token: set it as `OPENAI_APPS_CHALLENGE` on the hosted app, which then answers it at `https://mcp.gaspwiki.com/.well-known/openai-apps-challenge`.
5. Wait for the tool scan, complete the review details and submit.

A change to the listing's text needs a new ZIP. A change to the tools is picked up by the portal's rescan.

The format and the rules: <https://developers.openai.com/plugins/build/plugins>, <https://developers.openai.com/plugins/deploy/submission> and <https://developers.openai.com/plugins/plugin-guidelines>.
