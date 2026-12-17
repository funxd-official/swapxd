# Where this directory comes from

`cli/` is a copy of [claude-swap](https://github.com/realiti4/claude-swap) by Onur Cetinkol, MIT-licensed (see [LICENSE](LICENSE), which must stay with the code).

- Copied from commit `9e6b5d309aeea3d8b592ab7635bfebbc03ad6f94` (2026-12-16), version 1.8.0b1.
- Left out: upstream's `.github/` and `.vscode/` folders.

## Changes made here

- `pyproject.toml`: added a `swapxd` command next to `cswap` and `claude-swap`, and a link to this fork.

Nothing else is changed. In particular the package is still called `claude-swap` inside: the Python package name, the Keychain service name, the data directory and the update check all keep upstream's names, so logins saved by upstream claude-swap keep working and the code that handles credentials is exactly upstream's.

## Updating from upstream

Copy the same files from a newer upstream commit over this directory, re-apply the change above, update the commit line, and run `uv run pytest`.
