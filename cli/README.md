<!-- README rule: say what the user can do, give a minimal example, and mention only caveats that change their decision.
     Mechanics go in docs/, rationale in the PR. When behavior changes, edit the existing text instead of appending. -->

<p align="center">
  <img src="https://raw.githubusercontent.com/funxd-official/swapxd/main/cli/assets/banner.png" alt="swapxd" width="760">
</p>

<p align="center">
  <b>swapxd is a multi-account switcher for Claude Code.</b>
</p>

<p align="center">
  <a href="#installation">Install</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#automatic-switching">Auto-switch</a> ·
  <a href="#interactive-dashboard-tui">Dashboard</a> ·
  <a href="#menu-bar-macos">Menu bar</a> ·
  <a href="#documentation">Docs</a>
</p>

> swapxd is a renamed copy of [claude-swap](https://github.com/realiti4/claude-swap) by Onur Cetinkol (MIT). See [UPSTREAM.md](UPSTREAM.md) for what differs.

---

Easily switch between multiple Claude accounts without logging out, or let it switch for you before you hit a rate limit. Track usage for every account in a live dashboard, and run accounts in parallel. Works with both the Claude Code CLI and the VS Code extension.

## Installation

```bash
uv tool install "git+https://github.com/funxd-official/swapxd#subdirectory=cli"     # or: pipx install "git+https://github.com/funxd-official/swapxd#subdirectory=cli"
```

swapxd is not on PyPI, so install it from this repository as shown, or from a checkout with `uv tool install ./cli`.

```bash
swapxd --version
```

### Updating

```bash
swapxd upgrade
```

It finds your uv or pipx install and upgrades it. On Windows it prints the command to run instead.

## Usage

### Add the account you are logged in with

```bash
swapxd add
```

This saves the login Claude Code is using now.

### Add other accounts

```bash
swapxd login
```

This prints a sign-in link. Open it in a private window, sign in to the other account and paste the code back. A normal window that is already logged in to claude.ai would sign in that account again. The account you are using stays active.

Logging in with another account inside Claude Code and running `swapxd add` works too. Do not run `/logout` first: current Claude Code may revoke the refresh token stored for the account you are leaving.

### Switch accounts

Rotate to the next account:

```bash
swapxd switch
```

Or switch to a specific account:

```bash
swapxd switch 2
swapxd switch user@example.com
swapxd switch dev                # or by alias, once set with `swapxd alias 2 dev`
```

Not sure which one? `swapxd list` shows every account's plan, 5-hour and 7-day usage and reset times at a glance, and `swapxd watch` keeps that view live in the [dashboard](#interactive-dashboard-tui):

```bash
swapxd list     # one-off snapshot
swapxd watch    # live view, stays open
```

<img src="https://raw.githubusercontent.com/funxd-official/swapxd/main/cli/assets/swapxd-list.png" width="760" alt="swapxd list on a terminal: a usage bar per window, coloured by severity, with reset times and the active account marked">

Or let swapxd auto-pick by remaining quota — `swapxd switch --strategy best` (most quota left) or `--strategy next-available` (skip rate-limited accounts).

**Note:** You usually don't need to restart — on Linux/Windows the new account is picked up automatically, and on macOS after the Keychain cache expires. To apply it instantly, restart Claude Code or reopen the VS Code extension tab. See [Tips](#tips) for the per-platform details.

### Automatic switching

Let swapxd watch your usage and switch for you. When the active account's 5-hour or 7-day window reaches the threshold (default 90%), it switches to the account with the most quota left — before you hit the limit, and safe to run while Claude Code is working:

```bash
swapxd auto                           # foreground loop, polls every 60s
swapxd auto --threshold 80            # switch earlier
swapxd auto --weekly-threshold 97     # let the weekly window run higher before switching
swapxd auto --model Fable             # also switch when the Fable weekly limit is hit
swapxd auto --strategy weekly-first   # spend the soonest-expiring weekly quota first
swapxd auto --once                    # single check-and-switch, for cron/scripts
swapxd auto --dry-run                 # log what it would do, never switch
```

Claude Code may pause an open session after an account switch. If you want it to continue on the new account without asking, run `swapxd config set claude.disableAccountDialog true` before starting Claude Code. See [Running alongside Claude Code](https://github.com/funxd-official/swapxd/blob/main/cli/docs/auto-switch.md#running-alongside-claude-code).

<details>
<summary>Strategies, per-account controls & behavior</summary>

**Strategies** (`--strategy`, or `swapxd config set autoswitch.strategy`):

| Strategy | Switches | Lands on |
|---|---|---|
| `best` (default) | when the active account reaches its threshold | the account with the most quota left |
| `weekly-first` | same as `best` | the account whose weekly window resets soonest |
| `consume-first` | at the threshold, and earlier whenever an account that resets sooner has room | the account whose weekly window resets soonest |
| `priority-consume-first` | whenever a higher-tier account is usable | your highest tier (`swapxd priority`), then the soonest weekly reset |

The weekly ones exist because weekly quota left unused at its reset is lost.

**Per-account controls**

- `swapxd disable <num|email>` holds an account out of rotation: auto-switch, bare `swapxd switch`, and the `best` / `next-available` strategies skip it until `swapxd enable` puts it back. It keeps its login and is still a valid explicit `swapxd switch <num|email>` target.
- `swapxd threshold <num|email> <pct>` gives one account its own switch-away line (40–99.9) in place of the global one.
- `swapxd priority <num|email> <tier>` ranks accounts for `priority-consume-first`: higher tiers (0–1000, default 0) are used first. The other strategies ignore tiers.

**Good to know**

- **Thresholds are switch-away lines, not hard caps.** With nothing under its line, or the active account at its limit, auto-switch still lands somewhere rather than stall. `priority-consume-first` is the exception: it never lands on an account at or over its line, so it holds and keeps polling.
- A cooldown (default 5 min) and a hysteresis margin stop it flip-flopping between accounts near the threshold.
- `--weekly-threshold 97` gives the 7-day and per-model windows their own line, so the weekly budget can run higher than the 5-hour window. `--threshold`, and any per-account threshold, then governs the 5-hour window only.
- `--model Fable` folds that model's weekly limit into the decision, for when you hit a per-model limit before the account-wide ones. Names are the per-model rows in `swapxd list` (e.g. `Fable: 100%`), matched case-insensitively.
- Accounts with no 5-hour window (Ultra) are judged on their 7-day and `--model` windows alone.
- If a usage check fails it keeps using the last-known numbers for a limited time while it retries, and an expired token on an idle machine makes it hold rather than fail over.
- An account whose refresh token has died is quarantined and reported until you [re-add it](#refresh-expired-tokens).
- API-key accounts are never rotated onto unless you pass `--include-api-key-accounts`.

For cron/systemd timers, `--once` reports the outcome in its exit code (`0` switched, `1` error, `2` nothing to do, `3` blocked — no viable target), and `--json` emits one JSON event per line:

```bash
*/5 * * * * swapxd auto --once --json >> ~/.swapxd-auto.log 2>&1
```

Defaults like the threshold and cooldown are configurable with `swapxd config set autoswitch.threshold 80` — flags override them (see [Configuration](#configuration)).

</details>

The exact rules (margins, landing, polling cadence, tier handling) are in [docs/auto-switch.md](https://github.com/funxd-official/swapxd/blob/main/cli/docs/auto-switch.md).

### Run multiple accounts at the same time (session mode)

Launch Claude Code as a specific account in the current terminal only — every other terminal and the VS Code extension stay on your default account, so two accounts can work in parallel.

```bash
swapxd run 2                     # launch Claude Code as account 2, here only
swapxd run user@example.com      # by email
swapxd run 2 -- --resume         # everything after '--' is forwarded to claude
swapxd run 2 --no-share-history  # keep this account's chat history to itself
swapxd rc 2                      # Remote Control: short for `swapxd run 2 -- remote-control`
```

Sessions use your normal `~/.claude` setup (settings, CLAUDE.md, skills, MCP servers, etc.) and share its chat history, so a conversation started under one account shows up in `--resume` under the others.

<details>
<summary>Good to know — chat history, MCP servers, your default account</summary>

- **Chat history** is shared by default. `--no-share-history` keeps an account's history to itself for one launch, `swapxd config set run.shareHistory false` for every launch.
- **MCP servers.** User-scope servers (`claude mcp add -s user`) are copied from your default profile on every launch, so manage them there. HTTP servers may ask you to authenticate once per account via `/mcp`.
- `--no-share` launches without your `~/.claude` setup (settings, skills, MCP servers). Chat history is a separate choice.
- **Your default account.** Running the account that is already your default login starts plain `claude` on that login instead of a session. `--require-session` refuses instead, for scripts that need the isolation.
- **Scripting.** swapxd's own notices go to stderr, so `swapxd run 2 -- -p "…" --output-format json | jq` works.
- API-key accounts can't be run in session mode.

</details>

The exact rules (what is shared and how, Windows, tokens, what waits for a running session) are in [docs/session-mode.md](https://github.com/funxd-official/swapxd/blob/main/cli/docs/session-mode.md).

<details>
<summary>Map accounts to directories — auto-pick per repo</summary>

Bind a directory to an account, and a bare `swapxd run` there launches that account in session mode — e.g. work account in work repos, personal elsewhere:

```bash
swapxd map 2 ~/work/client-app   # map a directory to account 2
swapxd map user@example.com      # map the current directory
swapxd map                       # list mappings
swapxd unmap ~/work/client-app   # remove one (defaults to current directory)

cd ~/work/client-app/src
swapxd run                       # → account 2, session mode
```

Subfolders inherit the nearest mapped ancestor. In an unmapped directory, `swapxd run` just launches plain `claude` with your default login (with `--require-session` it refuses instead). Mappings are per-machine (not part of `swapxd export`) and are cleaned up when their account is removed.

</details>

### Claude Desktop, a window per account (macOS and Windows, experimental)

`swapxd desktop 2` opens a Claude Desktop window for account 2 beside your normal app; each account's window keeps its own sign-in, and you sign in there once. `swapxd desktop` lists the windows. Details and limits are in [docs/desktop.md](https://github.com/funxd-official/swapxd/blob/main/cli/docs/desktop.md).

### Interactive dashboard (TUI)

Run `swapxd` on its own (or `swapxd tui`) for the full-screen dashboard: live usage for every account, switching, and the auto-switcher, all keyboard-driven. `swapxd watch` opens it straight to the live monitor. Works on macOS, Linux, and Windows.

<img src="assets/tui-watch.png" width="760" alt="swapxd watch — live 5h/7d usage bars for every account, with reset times and the active account marked">

### Refresh expired tokens

If an account's login expires or its refresh token dies (auto-switch quarantines and reports such an account), sign it in again:

```bash
swapxd login 2
```

This replaces the stored login without creating a duplicate, whether or not it is the account you are using. You can also replace its stored credentials from a known-good export: a plain `swapxd import backup.swapxd` replaces dead-token slots on its own (a stale export can carry an already-superseded token).

### Other commands

```bash
swapxd run 2                     # Run an account in this terminal only (session mode)
swapxd rc 2 laptop -w            # Remote Control named laptop, each new session in its own git worktree
swapxd auto                      # Auto-switch when nearing rate limits (see above)
swapxd config                    # Show or edit settings (see Configuration below)
swapxd list                      # Show all accounts with 5h/7d usage and reset times
swapxd list --token-status       # Add source-labelled OAuth token diagnostics
swapxd list --usable-first       # Usable accounts first, then those at a limit by when they free up
swapxd status                    # Show current account
swapxd login --email me@x.com    # Sign in to another account, pre-filling its address
swapxd add --slot 3              # Add account to a specific slot (prompts before overwrite)
swapxd add --alias dev           # Add account and give it a short alias
swapxd remove 2                  # Remove an account
swapxd disable 2                 # Hold an account out of auto-rotation (keeps its login)
swapxd enable 2                  # Return a disabled account to rotation
swapxd threshold 2 85            # Switch away from account 2 at 85%, not the global default
swapxd threshold 2 --unset       # Return account 2 to the global default
swapxd threshold                 # Show the global default and every per-account override
swapxd priority 2 100            # Use account 2 before lower tiers (priority-consume-first strategy)
swapxd priority 2 --unset        # Return account 2 to tier 0
swapxd priority                  # Show every account's tier
swapxd alias 2 dev               # Give an account a short alias (usable anywhere NUM|EMAIL is)
swapxd alias 2 --unset           # Remove an account's alias
swapxd alias                     # List all aliases
swapxd move 2 1                  # Assign an account to a slot (relocates to an empty slot, swaps if taken)
swapxd swap 2 3                  # Exchange two accounts' slot numbers
swapxd tokens [--hours N]        # Tokens sent/received per account and prompt, from this computer's Claude Code logs
swapxd unclaimed                 # List stashed credential entries (slot + why they were stashed)
swapxd unclaimed --purge ID      # Drop one (deletes its bytes; recover with `swapxd login`)
swapxd tui                       # Interactive dashboard (also: bare `swapxd`)
swapxd watch                     # Dashboard, opened on the live watch page
swapxd upgrade                   # Upgrade swapxd to the latest version
swapxd purge                     # Remove all swapxd data
```

The original flag spellings (`swapxd --switch`, `swapxd --list`, ...) keep working.

## Tips

- **Do you need to restart after switching?** Usually not. On **Linux and Windows**, credentials are stored in a file and Claude Code re-reads them whenever that file changes, so the new account takes effect on your next message — no restart needed. On **macOS**, credentials live in the Keychain, which Claude Code caches for about 30 seconds; a running session picks up the switch once that cache expires. Restart Claude Code (or close and reopen the VS Code extension tab) only if you want the change to apply instantly.
- **Continuing sessions after switching:** You can keep the same conversation after a `swapxd switch` from any terminal. Claude Code may ask before continuing on the new account. If you'd prefer a clean start, close and reopen Claude Code (or the VS Code extension tab) and use `--resume` to pick your previous session. Either way, the first message on the new account may use more tokens as the conversation cache rebuilds. Your conversation stays available when you switch accounts. If the accounts belong to different organizations, [some models](https://platform.claude.com/docs/en/build-with-claude/preserved-thinking#account-bound-thinking) may need to work through earlier steps again because they can't reuse the original account's thinking. This applies between separate personal plans too, since each is its own organization.
- **"This session belongs to another account":** After a switch, Claude Code can stop an open session with this until you answer the dialog, and end background agents running in it. To let open sessions carry on, run `swapxd config set claude.disableAccountDialog true`; see [Running alongside Claude Code](https://github.com/funxd-official/swapxd/blob/main/cli/docs/auto-switch.md#running-alongside-claude-code).

## How it works

- Backs up OAuth tokens and config when you add an account
- Swaps only the account-specific Claude login when you switch accounts;
  live account-independent OAuth state (such as MCP server logins) is
  preserved instead of being overwritten by a slot's older snapshot
- Account credentials stored securely using platform-appropriate methods
- Switches (manual and automatic) hold Claude Code's own credential locks while writing, so a swap never interleaves with a token refresh
- Auto-switch freshens a target's token before activating it, and quarantines accounts whose refresh token has died until you [re-add them](#refresh-expired-tokens)
- Usage numbers refresh every few minutes — faster for an account being used or close to switching, slower for idle ones — keeping swapxd comfortably inside Anthropic's rate limits however many dashboards you keep open on a machine. An age note like `· 6m ago` just means the next scheduled check hasn't come yet, not that something is stuck. A `last read 2h ago (http-429)` line above an account's numbers means its latest check failed, and a row reading `?   reset <time>` (a bare `?` in the menu bar) is a window that has reset since the numbers were read.
- The plan shown after each slot (`· Ultra`, `· Pro`, `· Team`) comes from your account profile and refreshes every six hours, independently of usage; a subscription that has lapsed shows as a highlighted `Free`.

## Data locations

| Platform | Credentials | Config backups |
|----------|-------------|----------------|
| Windows | File-based (inside the backup directory, under `credentials/`) | `~/.swapxd-backup/` |
| macOS | macOS Keychain | `~/.swapxd-backup/` |
| Linux / WSL | File-based (inside the backup directory, under `credentials/`) | `${XDG_DATA_HOME:-~/.local/share}/swapxd/` |

Session-mode profiles (`swapxd run`) live under the backup directory in `sessions/`. Claude Desktop windows (`swapxd desktop`) keep their data in `desktop/`. Tool preferences (`settings.json`) and auto-switch state (`autoswitch_state.json` — cooldown and quarantined accounts; delete it to reset) live in the backup directory root.

On Linux/WSL, set `XDG_DATA_HOME` to override the default location.

The log file, `swapxd.log`, is in the backup directory too. Add `--debug` to a command (`swapxd list --debug`) to record debug detail and print it to the terminal.

<details>
<summary>Shared home directories (NFS, clusters)</summary>

If several machines share your home directory, run swapxd on only one of them at a time, counting a `swapxd auto` or dashboard left running and any session started with `swapxd run`. swapxd finds running sessions by local process id, and on NFS mounts where locks are local to each machine (`nolock`, `local_lock=all` or `local_lock=flock`) two machines can both take its lock and change the account list or refresh the same login at once.

</details>

## Menu bar (macOS)

<details>
<summary>Optional macOS menu bar app — usage at a glance, click to switch</summary>

Needs the `menubar` extra (macOS only):

```bash
uv tool install "swapxd[menubar] @ git+https://github.com/funxd-official/swapxd#subdirectory=cli"
swapxd menubar
```

Shows every account's 5h / 7d / spend usage and switches with a click (specific / rotate / best / next-available), plus the TUI's add / disable-enable / remove / refresh actions. `swapxd menubar` hands it to launchd and returns: it keeps running after you close the terminal, comes back at login, and is restarted if it crashes. *Quit* in the menu stops it until the next login; *Settings → Start at login* turns the login start off.

Auto-switching is off until you turn it on, with *Settings → Auto-switch accounts* or `swapxd menubar --auto-switch`. It runs the same engine as [`swapxd auto`](#automatic-switching) with the same `autoswitch.*` settings, so the menu bar and CLI stay in sync, and the menu's first row shows whether it is running, off, or stopped (click to restart) and when usage was last refreshed.

```bash
swapxd menubar --service-status      # running? pid? starts at login? auto-switch on?
swapxd menubar --auto-switch         # turn auto-switch on (--no-auto-switch: off)
swapxd menubar --uninstall-service   # stop it and remove the LaunchAgent
swapxd menubar --foreground          # run attached to this terminal, for debugging
```

`swapxd upgrade` restarts a running menu bar when the build changed. The wrapper app in `/Applications`, file locations, environment handling and the Login Items switch are in [docs/menubar.md](https://github.com/funxd-official/swapxd/blob/main/cli/docs/menubar.md).

</details>

## Advanced

### Configuration

Tool preferences live in `settings.json` in the backup root; `swapxd config` reads and edits it with validation, so you never have to find the file or guess valid ranges. To keep a `settings.json` under version control untouched, create an untracked `settings.local.json` beside it: it overrides `settings.json`, and edits are then written to it alone.

<details>
<summary>Commands & usage</summary>

```bash
swapxd config                              # list effective settings ("(default)" = not set)
swapxd config get autoswitch.threshold
swapxd config set autoswitch.threshold 80  # validated: rejects out-of-range values loudly
swapxd config set autoswitch.weeklyThreshold 97  # own switch line for the 7-day/per-model windows
swapxd config set autoswitch.model Fable   # per-model switching (see "auto"); Fable,Opus for several
swapxd config set claude.disableAccountDialog true  # open Claude Code sessions carry on after a switch (see "auto")
swapxd config set run.shareHistory false   # each account keeps its own chat history (see "run")
swapxd config set updates.check true       # daily PyPI lookup for a "newer version" hint (off by default)
swapxd config set usage.headerProbe true   # opt in: setup-token usage via a 1-token request (see "add-token")
swapxd config set usage.fableProbe true    # opt in: also their Fable weekly limit, via a 1-token Fable request
swapxd config set usage.requestLog true    # opt in: log one line per usage request (slot, token tag, request id, cf-ray)
swapxd config unset autoswitch.threshold   # back to the default
swapxd config path                         # where settings.json lives
```

`swapxd config --help` lists every key with its valid range and default. Hand-editing the file still works — `swapxd config` is just a safer front door, and it points out any key in the file that nothing reads (a typo, say). `list` and `get` take `--json` for scripting.

</details>

### Backup and migration

Move account data between machines or back it up:

```bash
swapxd export backup.swapxd                    # All accounts to a file
swapxd export backup.swapxd --account 2        # One account
swapxd export backup.swapxd --full             # Include full ~/.claude.json and credential object (same-PC backup)
swapxd import backup.swapxd                    # Skips accounts that already exist
swapxd import backup.swapxd --force            # Overwrite existing
```

The export file is plaintext JSON and, by default, carries only each account's own login — machine-shared MCP/plugin OAuth tokens and the device token stay on the source machine (`--full` keeps everything, for same-PC backups). If you need encryption, pipe through your tool of choice (e.g. `swapxd export - | gpg -c > backup.gpg`).

If an imported account is the one you're currently logged in as, activate the imported credentials with `swapxd switch N --force` (a plain `switch` to the current account is a safe no-op and won't touch the import).

### Share usage readings between machines

Machines that hold the same accounts can end up sharing one usage-endpoint rate limit, so their polling adds up (this is the limit on how often usage can be read, not your subscription quota). `import-usage` lets one machine poll and hand its readings to the others:

```bash
swapxd list --json | ssh laptop swapxd import-usage - --hold 600
```

<details>
<summary>How it works — matching, holds & when a hold ends</summary>

Machines share that rate limit when they share a login (moved between them with `export`/`import`, so the same token is live on each), or when the account's usage requests are limited per account rather than per token.

The input is `swapxd list --json` output. Each row with `usageStatus: "ok"` is matched to a local account by email and organization, and adopted when it is newer than the reading already stored. Its age comes from `usageAgeSeconds`, so the two machines' clocks never have to agree; a script that delays the hand-over should add the delay to that field. `--hold SECONDS` keeps every collector on the receiving machine (`list`, `status`, `auto`, the dashboard, the menu bar) from fetching those accounts for that long, and the held reading stays trusted for switch decisions meanwhile. A hold never runs past the reading's earliest window reset (per-model windows included), nor past an hour after the reading was taken. Renew it with each hand-over, or lift it early with `--hold 0`; when it lapses, the machine goes back to fetching for itself.

</details>

### JSON output for scripting

Add `--json` to `list`, `status`, or `switch` to emit a single machine-readable JSON object on stdout (human-readable notices go to stderr). Useful for scripting auto-swap and quota tracking.

```bash
swapxd list --json                   # all accounts with usage/quota
swapxd status --json                 # current active account
swapxd switch --strategy best --json # switch, then report the result
swapxd switch 2 --json
```

<details>
<summary>Example output</summary>

```json
{
  "schemaVersion": 1,
  "activeAccountNumber": 2,
  "accounts": [
    { "number": 2, "email": "you@example.com", "active": true, "usageStatus": "ok",
      "usage": { "fiveHour": { "pct": 25.0, "resetsAt": "2026-06-22T23:29:59Z" },
                 "sevenDay": { "pct": 16.0, "resetsAt": "2026-06-26T17:59:59Z" } } }
  ]
}
```

Every payload carries a `schemaVersion` (currently `1`); on a handled error stdout is `{"schemaVersion":1,"error":{...}}` with a non-zero exit code. `--switch`/`--switch-to` report `{"switched": true|false, "from": …, "to": …, "reason": …}`.

</details>

`swapxd auto --json` emits an event *stream* instead — one JSON object per line (`{"schemaVersion":1,"event":"switch","ts":…, …}` with kinds like `poll`, `switch`, `no-switch`, `account-quarantined`, `all-exhausted`, `error`). The contract is additive: new kinds and fields may appear, so scripts should ignore unknown ones.

Every optional field (usage age, last-known usage, fetch errors, pace, login expiry, …) is listed in [docs/json-output.md](https://github.com/funxd-official/swapxd/blob/main/cli/docs/json-output.md).

### Add an account from a raw token or API key

Register a long-lived setup-token (from `claude setup-token`) or a Console API key (`sk-ant-api03-...` workspace key, `sk-ant-usr-...` personal key, or a service-account key) directly, without the browser login — useful on headless servers or when receiving a token from another machine. The token type is auto-detected:

```bash
swapxd add-token sk-ant-oat01-...             # OAuth setup-token
swapxd add-token sk-ant-api03-...             # API key (any Console key family)
swapxd add-token sk-ant-oat01-... --slot 3
swapxd add-token - --slot 3                   # read token from stdin
swapxd add-token --email user@example.com     # optional label override
```

`--email` is optional; omitted values use `setup-token-{slot}@token.local` (or `api-key-{slot}@token.local` for API keys). No Anthropic API calls are made.

A claude.ai session key (`sk-ant-sid...`, the browser's `sessionKey` cookie) is refused: Claude Code cannot sign in with one. Use `swapxd login` for that account instead.

<details>
<summary>Limits — setup-token usage & API-key accounts</summary>

- **Setup-tokens show `usage unavailable` by default**, because the usage endpoint does not answer them (their scope is inference-only). With `swapxd config set usage.headerProbe true`, swapxd reads their 5h/7d utilization from the rate-limit headers of a 1-output-token Haiku request instead, sent at the normal poll cadence. `swapxd config set usage.fableProbe true` adds Fable's weekly window from a second 1-output-token Fable request per poll (the headers report a model's own weekly limit only on that model's responses; an account without Fable access just shows no Fable row). Once that window is used up, swapxd keeps the row and sends no Fable request until it resets, so it does not keep asking a model that would refuse or bill usage credits. Each probe is a real (tiny) request on that account's subscription, which is why both are off by default.
- **What the probe can't do.** Other per-model windows and extra-usage spend are not in those headers. A reading missing the 5h or 7d window (or a window `autoswitch.model` names; Fable's needs `usage.fableProbe`) is shown but not used for auto-switching. An account the server rejects for quota is marked as at its limit, with no further probe, until the refusal's `Retry-After` passes.
- **API-key accounts.** Any bare `sk-ant-...` value that is not an OAuth token (`sk-ant-oat...`) or a session key (`sk-ant-sid...`) registers a managed API-key account (the kind Claude Code uses after `/login` with a key). It switches like any other account, but API keys have no subscription quota, so they show no usage and the usage-aware `switch` strategies never skip them as rate-limited. Use keys scoped to a single workspace: a multi-workspace key needs an `anthropic-workspace-id` header on every request, which Claude Code does not add for a stored key.

</details>

**Note:** Third-party providers configured through `ANTHROPIC_BASE_URL`, `ANTHROPIC_API_KEY` or `ANTHROPIC_AUTH_TOKEN` are not managed or switched; those exported variables stay in effect after a switch, so unset them to use the swapped account.

## Documentation

- [docs/auto-switch.md](https://github.com/funxd-official/swapxd/blob/main/cli/docs/auto-switch.md) — the exact auto-switch rules: hysteresis margins, landing rules, per-account thresholds and tiers, polling cadence. Read it to find out why it did or didn't switch.
- [docs/session-mode.md](https://github.com/funxd-official/swapxd/blob/main/cli/docs/session-mode.md) — how `swapxd run` works: session profiles, what is shared from `~/.claude`, chat history, MCP servers, tokens, and what waits for a running session. Read it when a session behaves differently from your normal Claude Code.
- [docs/desktop.md](https://github.com/funxd-official/swapxd/blob/main/cli/docs/desktop.md) — how `swapxd desktop` opens a Claude Desktop window per account on macOS and Windows: signing in, what the windows share, where the data is. Read it before relying on it; it is experimental.
- [docs/json-output.md](https://github.com/funxd-official/swapxd/blob/main/cli/docs/json-output.md) — every field in `--json` output, including the optional ones. Read it before writing a script against `swapxd list --json` or `swapxd auto --json`.
- [docs/menubar.md](https://github.com/funxd-official/swapxd/blob/main/cli/docs/menubar.md) — how the macOS menu bar runs under launchd: start at login, the wrapper app in `/Applications`, file locations, upgrades, the Login Items switch. Read it when the icon is missing or the service misbehaves.

`swapxd --help` and `swapxd <command> --help` document every flag.

## Uninstall

Remove all data:

```bash
swapxd purge
```

Then uninstall the tool:

```bash
uv tool uninstall swapxd
# or
pipx uninstall swapxd
```

## Requirements

- Python 3.12+
- Claude Code installed and logged in

## Contributing

[CONTRIBUTING.md](https://github.com/funxd-official/swapxd/blob/main/cli/CONTRIBUTING.md) covers running from source, debugging, the tests and what a pull request should look like.

## License

MIT
