# swapxd

Switch between Claude Code accounts from VS Code: a sidebar panel, a status bar item and a quick pick, on top of a bundled copy of the [claude-swap](https://github.com/realiti4/claude-swap) CLI.

Status: skeleton. It compiles and the JSON parsing is tested, but it has not been run inside VS Code against real accounts yet.

## What is in this repo

- `cli/`: the command-line tool, a copy of claude-swap renamed to swapxd. See [cli/UPSTREAM.md](cli/UPSTREAM.md) for where it comes from and what was changed.
- everything else: the VS Code extension, which runs that tool.

## Requirements

The extension does not store or touch Claude credentials itself. It runs the `swapxd` command, so install the CLI from this repo first:

```bash
uv tool install ./cli
```

Add your accounts once with `swapxd add` / `swapxd login`, or with the + button in the panel.

## Install the extension

A packaged build is in [dist/swapxd-0.0.1.vsix](dist/swapxd-0.0.1.vsix). In VS Code: Extensions, the `...` menu, "Install from VSIX…". Rebuild it after code changes with `npx @vscode/vsce package --skip-license -o dist/`.

## What it does

| In VS Code | Runs |
|---|---|
| Panel and status bar: accounts, 5h/7d usage | `swapxd list --json` |
| Switch on a card, quick pick | `swapxd switch <number> --json` |
| Rotate to next | `swapxd switch --json` |
| Pick best quota | `swapxd switch --strategy best --json` |
| "In rotation" checkbox | `swapxd enable <number>` / `swapxd disable <number>` |
| Sign in, Add account | `swapxd login [number]` in a terminal |
| Auto-switch on | `swapxd auto --json --threshold … --strategy …`, kept running in the background |

Settings are under `swapxd.*` (CLI path, refresh interval, auto-switch threshold and strategy).

## Development

```bash
npm install
npm test
```

Press F5 in VS Code ("Run Extension") to try it in a development window.

```
src/cswapJson.ts    types and parsing for the CLI's JSON (no vscode import, unit-tested)
src/cswap.ts        runs the swapxd CLI
src/autoSwitch.ts   keeps `swapxd auto --json` running and reads its events
src/accountsView.ts sidebar webview provider
src/extension.ts    commands, status bar, quick pick, wiring
media/view.js|css   the sidebar page
```

## Relation to claude-swap

`cli/` is claude-swap's code, MIT-licensed, by Onur Cetinkol; its LICENSE file stays with it. The extension depends on the CLI's documented JSON output ([cli/docs/json-output.md](cli/docs/json-output.md), `schemaVersion` 1).
