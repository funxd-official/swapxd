# Security

swapxd stores login credentials. If you find a flaw in how it stores, moves or exposes them, please report it privately and not in a public issue.

## Reporting a vulnerability

Use [Report a vulnerability](https://github.com/funxd-official/swapxd/security/advisories/new) on GitHub. Only the maintainer can see the report.

Say which swapxd version and operating system you used and how to reproduce the problem. Do not include a token, an API key or the contents of a credential file.

I maintain swapxd in my spare time, so a reply can take a while. Fixes go into the next release; older releases are not patched.

## What is not a vulnerability

A program that runs as your own user can read the credentials swapxd stores. The same is true of the login Claude Code keeps for itself, and swapxd does not try to protect against it.

Anything else that is not a security problem belongs in the [bug report form](https://github.com/funxd-official/swapxd/issues/new/choose).
