# swapxd

Switch between Claude Code accounts from VS Code: a sidebar panel, a status bar item and a quick pick, on top of a bundled copy of the [claude-swap](https://github.com/realiti4/claude-swap) CLI.

Status: skeleton. It compiles and the JSON parsing is tested, but it has not been run inside VS Code against real accounts yet.

## What is in this repo

- `cli/`: the command-line tool, a copy of claude-swap with a `swapxd` command added. See [cli/UPSTREAM.md](cli/UPSTREAM.md) for where it comes from and what was changed.
- everything else: the VS Code extension, which runs that tool.

## Requirements

The extension does not store or touch Claude credentials itself. It runs the `swapxd` command, so install the CLI from this repo first:

```bash
uv tool install ./cli
```

Add your accounts once with `swapxd add` / `swapxd login`, or with the + button in the panel. The tool's own help and docs still call the command `cswap`; both names run the same program.

## What it does

| In VS Code | Runs |
|---|---|
| Panel and status bar: accounts, 5h/7d usage | `cswap list --json` |
| Switch on a card, quick pick | `cswap switch <number> --json` |
| Rotate to next | `cswap switch --json` |
| Pick best quota | `cswap switch --strategy best --json` |
| "In rotation" checkbox | `cswap enable <number>` / `cswap disable <number>` |
| Sign in, Add account | `cswap login [number]` in a terminal |
| Auto-switch on | `cswap auto --json --threshold … --strategy …`, kept running in the background |

Settings are under `swapxd.*` (CLI path, refresh interval, auto-switch threshold and strategy).

## Development

```bash
npm install
npm test
```

Press F5 in VS Code ("Run Extension") to try it in a development window.

```
src/cswapJson.ts    types and parsing for cswap's JSON (no vscode import, unit-tested)
src/cswap.ts        runs the cswap CLI
src/autoSwitch.ts   keeps `cswap auto --json` running and reads its events
src/accountsView.ts sidebar webview provider
src/extension.ts    commands, status bar, quick pick, wiring
media/view.js|css   the sidebar page
```

## Relation to claude-swap

`cli/` is claude-swap's code, MIT-licensed, by Onur Cetinkol; its LICENSE file stays with it. The extension depends on the CLI's documented JSON output ([cli/docs/json-output.md](cli/docs/json-output.md), `schemaVersion` 1).
