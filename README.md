# Autonomous Email-Driven Agent

A standalone Claude Code skill that processes email-driven tasks autonomously with full CLI, file, and browser access.

## Features

✅ **Email-Driven Task Execution** — Send emails with subject `Claude Task` to trigger autonomous task processing
✅ **Full Tool Access** — CLI commands, file operations, browser automation, code generation
✅ **Permission-Based Actions** — Asks for approval on destructive/out-of-scope operations
✅ **Secure by Default** — Whitelisted senders, encrypted credentials, audit trail logging
✅ **IMAP/SMTP Support** — Works with any email provider (tested with IONOS)
✅ **Real-Time Polling** — Checks inbox every 2 minutes for new tasks

## Quick Start

### Installation

```bash
npm install
cp .env.example .env
# Edit .env with your email credentials and API keys
```

### Configuration

Edit `.env` with:
- IMAP server details (host, port, credentials)
- SMTP server details (host, port, credentials)
- Whitelisted sender email addresses
- Anthropic API key

### Running

```bash
npm run build
npm start
```

The agent will:
1. Connect to your email inbox
2. Poll every 2 minutes for new emails
3. Process emails matching: sender in whitelist + subject = "Claude Task"
4. Execute tasks via Claude API with tool access
5. Send results back via email

## Email Format

Send an email to the configured agent email with:
- **From**: One of 4 whitelisted addresses
- **Subject**: `Claude Task` (exact match)
- **Body**: Task description (free-form text)

Example:
```
To: agent@example.com
From: authorized-user@example.com
Subject: Claude Task

Write a file to my desktop called test.txt with some content.
```

## Whitelisting

Edit `.env` to set whitelisted senders:
```
WHITELISTED_SENDERS=user1@example.com,user2@example.com,user3@example.com,user4@example.com
```

## Safety Features

- ✅ Whitelisted senders only
- ✅ Exact subject line matching
- ✅ Permission gate for dangerous operations
- ✅ No access to system directories without approval
- ✅ Audit trail of all operations
- ✅ Configurable resource limits

## Tools Available

- **CLI**: Execute bash, git, npm commands
- **Files**: Read/write files (with constraints)
- **Browser**: Playwright automation (screenshots, form filling, navigation)
- **Code**: Generate and modify code via Claude

## Development

```bash
npm run build    # Compile TypeScript
npm run dev      # Run with ts-node (development)
npm test         # Run tests
npm run lint     # Lint code
```

## Architecture

```
Email Inbox → IMAP Listener → Sender Validation → 
Subject Validation → Task Extraction → SQLite Queue → 
Claude Agent Loop → Tool Execution → Email Response
```

## Database

SQLite database tracks:
- Task history (status, timestamps, results)
- Execution logs (detailed operation records)
- Approval requests (permission workflow)

Located at: `./data/agent.db`

## Logging

Logs are written to `./logs/` with structured JSON formatting for easy parsing.

## Performance

- Inbox check: Every 2 minutes
- Email parsing: Streaming via mailparser
- Task execution: Concurrent with timeout limits
- Memory: Minimal footprint (<50MB)

## License

MIT

## Support

For issues or questions, check the logs at `./logs/` or review the source code in `./src/`
