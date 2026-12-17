# Where this directory comes from

`cli/` is a renamed copy of [claude-swap](https://github.com/realiti4/claude-swap) by Onur Cetinkol, MIT-licensed (see [LICENSE](LICENSE), which must stay with the code).

- Copied from commit `9e6b5d309aeea3d8b592ab7635bfebbc03ad6f94` (2026-12-16), version 1.8.0b1.
- Left out: upstream's `.github/` and `.vscode/` folders.

## Changes made here

1. **Renamed to swapxd throughout**: the command (`cswap`, `claude-swap` -> `swapxd`), the Python package (`claude_swap` -> `swapxd`), the distribution name, and every identifier built from those names. That includes where data is stored, so swapxd and upstream claude-swap do not share accounts:
   - data directory: `~/.claude-swap-backup` -> `~/.swapxd-backup`, and `claude-swap` -> `swapxd` under `~/.local/share` on Linux
   - macOS Keychain service: `claude-swap` -> `swapxd`
   - export files: `*.cswap` -> `*.swapxd`
   - environment variables: `CSWAP_*`, `CLAUDE_SWAP_*` -> `SWAPXD_*`
   - macOS launchd label and bundle id: both are now `com.swapxd.menubar`
2. **Links** to upstream's docs and repo point at this repo. Links to specific upstream issues and pull requests still point upstream.
3. **`updates.check` is off by default.** swapxd is not published on PyPI, so the daily "newer version" lookup could only find someone else's package of that name. `swapxd upgrade` still runs your package manager's upgrade for the source you installed from.
4. Tests adjusted for 3, and one temp-folder name in `tests/test_real_store_guard.py` that the rename made collide with a path hint.

Logins saved by upstream claude-swap are not picked up. Move them with upstream's `cswap export` and rename the file to `.swapxd`, or sign in again with `swapxd login`.

## Known leftovers

- A few messages printed by the code (the macOS menu bar's "install the menubar extra" hints in `cli.py` and `menubar.py`) still suggest `uv tool install 'swapxd[menubar]'`, which would look on PyPI. Install the extra from this repository instead, as the README shows.
- Issue numbers mentioned in comments and docs (`issue #612`) are upstream's.

## Updating from upstream

There is no automatic way. Copy a newer upstream commit into a scratch folder, apply the same renames, and compare with this directory.
