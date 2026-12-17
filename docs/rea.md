# Using REA in this project

[REA](https://github.com/morluto/rea) connects an AI coding agent (Claude Code,
Codex, Cursor and others) to reverse-engineering tools over MCP. For this
project it is used on the reference website: reading its JavaScript bundles,
network requests, and page structure to explain how each feature works.

## Install

Requires Node.js. From a trusted folder **outside** this repository:

```bash
npx rea-agents@7.2.0 setup --client claude_code --yes
```

Then restart Claude Code. Use `--client <name>` for another agent, or run
`npx rea-agents setup` with no flags for the interactive version.

In Claude Code cloud sessions, the same command runs from the environment's
setup script, so each new session starts with REA registered.

Check it is ready:

```bash
npx rea-agents@7.2.0 doctor --json
```

Website and JavaScript analysis need nothing else. The optional decompilers
(Hopper, Ghidra, IDA) are only needed for native binaries.

## How we use it

- Ask the agent, for example: "Use REA to explain how bidding works on
  https://cpl-auction-chanakya-university.vercel.app/".
- Record each finding in [`analysis.md`](analysis.md) with the evidence REA
  returned (file, function, request) and anything still unknown.
- Rebuild from the notes, not by copying the original site's code or assets.

## Ground rules

- Only analyse what the site serves publicly; no logins we don't own, no load
  testing, no bypassing access controls.
- Use our own name, branding and assets in the rebuilt app.
