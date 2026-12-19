# Workflows

One folder per workflow. Each folder contains:

| File | Purpose |
|---|---|
| `spec.md` | The signed-off design (Design stage): trigger, data, steps, failure paths, who is alerted |
| `workflow.json` | n8n export (no credentials — n8n leaves them out of exports) |
| `runbook.md` | Plain-English runbook: what it does, what it touches, what to do if it stops |

Client-specific builds: name the folder `<client>-<workflow>` and keep it in a private repository if it contains client details.

## Index

| Workflow | Status |
|---|---|
| [lead-response](lead-response/) | Reference build — logic tested locally, live test to do (Slack and Google-only versions) |
