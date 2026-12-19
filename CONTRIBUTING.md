# Contributing

This is Fettle Automation Studio's working repository. Contributions are by invitation.

## Workflow

1. Pick an issue from the project board and assign yourself.
2. Create a branch: `feature/<short-name>` or `fix/<short-name>`.
3. Keep commits small; reference the issue (`Refs #12`, `Closes #12`).
4. Open a pull request and request a review before merging to `main`.

## Rules

- **Never commit secrets** — API keys, passwords, tokens, client credentials. n8n credentials stay in n8n.
- **Never commit client personal data.** Use made-up sample data in specs and tests.
- Client-specific workflows go in a private repository.
- Every workflow needs a `spec.md` and `runbook.md` (see [`templates/`](templates/)).
- Write documentation in plain English (UK spelling).
