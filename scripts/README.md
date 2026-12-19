# Scripts

Helper scripts used alongside n8n workflows (data clean-up, one-off imports, exports).

Scripts:
- [`send-test-enquiry.sh`](send-test-enquiry.sh) – sends test enquiries to the lead-response webhook

Rules:
- No secrets in scripts. Read credentials from environment variables.
- Each script starts with a comment saying what it does and which workflow uses it.
