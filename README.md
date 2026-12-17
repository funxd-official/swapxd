# swapxd

Switch between Claude Code accounts from VS Code: a sidebar panel, a status bar item and a quick pick, on top of the [claude-swap](https://github.com/realiti4/claude-swap) CLI (`cswap`).

Status: skeleton. It compiles and the JSON parsing is tested, but it has not been run inside VS Code against a real `cswap` yet.

## Requirements

swapxd does not store or touch Claude credentials. It runs `cswap`, which must be installed:

```bash
uv tool install claude-swap     # or: pipx install claude-swap
```

Add your accounts once with `cswap add` / `cswap login`, or with the + button in the panel.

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

No claude-swap code is copied here. swapxd depends on its documented JSON output ([docs/json-output.md](https://github.com/realiti4/claude-swap/blob/main/docs/json-output.md), `schemaVersion` 1) and command names. claude-swap is MIT-licensed, by Onur Cetinkol.
