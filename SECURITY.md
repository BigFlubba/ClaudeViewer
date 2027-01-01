# Security

## Reporting a vulnerability

Please **do not** open a public GitHub issue for a security problem.

Use a [private GitHub security advisory](https://github.com/BigFlubba/ClaudeViewer/security/advisories/new)
on this repository, or email the maintainer at the address on their GitHub
profile.

Include:

- Affected version or commit
- What an attacker would need (account, network, physical device)
- Steps to reproduce
- Impact (data exposure, script injection, etc.)

We will acknowledge the report and work on a fix before any public write-up.

## Deployment baseline

The viewer processes everything locally in the browser — no data leaves the
device, no server-side storage. For a self-hosted instance (Docker), serve it
over HTTPS if you want the File System Access API ("remember folder" /
local-directory reload) to work on non-localhost addresses; on `localhost` or
via `file://` the app degrades gracefully to the folder picker.