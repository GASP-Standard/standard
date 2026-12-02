# Security

## Reporting a vulnerability

Email [hello@gaspwiki.com](mailto:hello@gaspwiki.com) with "Security" in the subject line. Say what you found, where it is and how to reproduce it. Report in private first, so a fix can ship before the details are public.

## What this covers

- `gasp-standard-mcp`, the MCP server on npm, built from `gasp-wiki-mcp/` in this repository
- The hosted endpoint `https://mcp.gaspwiki.com/mcp`, which serves that package. It is read-only and holds the standard alone: no company's data reaches it
- `gasp-ossie-validator`, the Python package on PyPI, built from `gasp-wiki-mcp/gasp-ossie-validator/`
- The site at https://gaspwiki.com

A wrong definition, formula or benchmark is a correction to the standard: open an issue as `CONTRIBUTING.md` describes.

## Supported versions

Fixes go into the latest release of each package. The hosted endpoint runs the latest release of `gasp-standard-mcp`.
