# Autonomous Email-Driven Agent

A powerful, self-contained Claude Code skill that processes tasks via email, executes them autonomously with full CLI/browser/file access, and asks for permission only when necessary.

## Quick Start

```bash
# 1. Configure
npm run setup

# 2. Install dependencies
npm install

# 3. Build
npm run build

# 4. Start the agent (runs 24/7)
npm start
```

## Overview

This skill turns your email inbox into a task processor:

```
📧 Email arrives      →  Agent processes  →  Claude decides  →  ✅ Task executes
task@email.com        →  task in queue     →  action/approval  →  Responds via email
```

### Key Features

- **Email-based task interface** - Send tasks via email to `agent@example.com`
- **Autonomous execution** - Handles standard operations (coding, testing, deployment) without approval
- **Smart permission requests** - Asks for approval only for dangerous or out-of-scope actions
- **Full Claude context** - Integrates with your knowledge vault for intelligent decision-making
- **Audit trail** - All actions logged to SQLite database
- **24-hour approvals** - Reminds you if a task awaits approval (no timeout)
- **Security-hardened** - Protected against command injection, path traversal, SSRF, XSS

### Capabilities

#### **Browser Automation** (Playwright)
- Navigate websites
- Click elements, fill forms
- Extract text content
- Take screenshots

#### **File Access** (Safe & Constrained)
- Read files (max 10MB by default)
- Write files (max 5MB by default)
- List directories
- Blocked: `/school/`, `/wycliffe/`, `/etc/`, `/usr/`, `/root/`

#### **CLI Execution** (Whitelisted)
- bash, sh, git, npm, node, python3, curl, wget
- Blocked: sudo, rm, rmdir, mount, chmod, dd, mkfs
- 30-second timeout per command

#### **Code Operations**
- Generate new code
- Modify existing files
- Search codebase with grep

## Configuration

### Environment Variables

All configuration is stored in `.env` (created by setup wizard):

```bash
# Email credentials (IMAP)
IMAP_HOST=imap.gmail.com
IMAP_USER=your-email@gmail.com
IMAP_PASSWORD=app-password

# Email sending (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=app-password

# Claude API
ANTHROPIC_API_KEY=sk-ant-...

# Security - Only these emails can send tasks
WHITELISTED_SENDERS=user1@example.com,user2@example.com

# Resource limits (optional - defaults shown)
MAX_READ_SIZE=10485760         # 10 MB
MAX_WRITE_SIZE=5242880         # 5 MB
CLI_TIMEOUT=30000              # 30 seconds
MAX_ITERATIONS=10              # Agent loop max
MAX_PATTERN_LENGTH=500         # Code search max
```

### Gmail Setup

If using Gmail:

1. Enable 2-factor authentication
2. Generate [app password](https://myaccount.google.com/apppasswords)
3. Use the 16-character app password in `.env`
4. Don't use your regular Gmail password

## Usage

### Sending Tasks via Email

**Email to**: `agent@example.com` (the address in your `.env`)

**Subject**: Task description
```
Fix the login bug in src/routes/auth.ts
```

**Body**: Detailed instructions
```
There's a null reference error on line 45 when username is empty.
Please fix it and run the tests to verify.
```

### Examples

#### Example 1: Bug Fix
```
To: agent@example.com
Subject: Fix null check in login endpoint

The login endpoint throws a 500 error when email is missing.
Please fix src/routes/auth.ts line 45 and run npm test.
```

**Agent Response**: "✅ Fixed! Added null check on line 45. All tests pass. Commit: abc123"

#### Example 2: Deployment
```
To: agent@example.com
Subject: Deploy to staging

Please deploy the latest changes to staging environment.
```

**Agent Response**: "✅ Deployed! Latest commit pushed to staging. Tests pass."

#### Example 3: Code Review
```
To: agent@example.com
Subject: Review and refactor error handling

Please review src/utils/error-handler.ts and suggest improvements.
Return a summary of changes.
```

**Agent Response**: "✓ Reviewed! Refactored 3 error handlers, added logging. See detailed changes: ..."

### Approval Workflow

Some actions require approval:

```
To: agent@example.com
Subject: Delete old config files
```

**Agent Response**:
```
⏸ AWAITING YOUR APPROVAL

Question:
Should I delete /config/old-settings.json and /config/legacy.yml?

Please reply with: YES, NO, or ASK <your question>
```

**Your Reply**:
```
To: agent@example.com
Subject: Re: [Task #42] Permission required

YES
```

**Agent Response**:
```
✅ TASK COMPLETED

Deleted 2 files:
- /config/old-settings.json
- /config/legacy.yml
```

## Architecture

### Directory Structure
```
autonomous-email-agent/
├── src/
│   ├── index.ts                 # Main entry point
│   ├── config.ts                # Load .env configuration
│   ├── types.ts                 # TypeScript interfaces
│   ├── logging.ts               # Winston logger
│   │
│   ├── email/
│   │   ├── imap-listener.ts     # Email polling
│   │   ├── email-parser.ts      # Parse tasks
│   │   ├── email-responder.ts   # Send responses
│   │   └── sender-validator.ts  # Whitelist check
│   │
│   ├── agent/
│   │   ├── agentic-loop.ts      # Claude API loop
│   │   ├── permission-gate.ts   # Approval logic
│   │   └── vault-loader.ts      # Context loading
│   │
│   ├── tools/
│   │   ├── browser-tool.ts      # Playwright
│   │   ├── file-tool.ts         # File access
│   │   ├── cli-tool.ts          # CLI execution
│   │   └── code-tool.ts         # Code operations
│   │
│   └── database/
│       ├── schema.ts            # Table definitions
│       └── db.ts                # SQLite operations
│
├── data/
│   └── agent.db                 # SQLite database
│
├── logs/
│   └── *.log                    # Operation logs
│
├── scripts/
│   ├── setup.sh                 # Configuration wizard
│   └── start.sh                 # Start agent
│
├── .env.example                 # Configuration template
├── .gitignore                   # Exclude secrets
├── package.json                 # Dependencies
└── README.md                    # This file
```

### Data Flow

```
1. IMAP Listener (2-min poll)
   ↓
2. Email Parser
   ↓
3. Store in SQLite
   ↓
4. Agentic Loop
   ├─ Load vault context
   ├─ Call Claude API with tools
   ├─ Evaluate permissions
   └─ Execute or request approval
   ↓
5. Email Responder
   ├─ Send completion/approval
   └─ Update SQLite audit trail
```

## Security Considerations

### What's Blocked

- **Paths**: `/school/`, `/wycliffe/`, `/etc/`, `/usr/`, `/root/`
- **Commands**: sudo, rm, rmdir, mount, chown, chmod, dd, mkfs
- **URLs**: Non-HTTP(S), localhost (SSRF protection)
- **Execution**: 30-second timeout, 10 iterations max

### What's Protected

- **Symlink attacks**: Paths dereferenced before validation
- **Command injection**: Token-based whitelist, exact matching
- **XSS in emails**: HTML-escaped output
- **File traversal**: Null bytes rejected, absolute paths enforced
- **API keys**: `.env` excluded from git, file permissions 600

### Best Practices

1. **Only whitelist trusted emails** - These addresses have full access
2. **Review approval requests** - Always check the context before approving
3. **Monitor logs** - Check `logs/` for suspicious activity
4. **Rotate API keys** - Update `ANTHROPIC_API_KEY` regularly
5. **Keep Node updated** - Security patches for dependencies

## Troubleshooting

### Agent Not Starting
```bash
# Check .env exists and is readable
ls -l .env

# Check dependencies installed
npm list

# Run in debug mode
LOG_LEVEL=debug npm start
```

### Emails Not Received
```bash
# Check IMAP credentials
npm run setup  # Reconfigure

# Check whitelist
grep WHITELISTED_SENDERS .env

# Check logs
tail -f logs/agent.log
```

### Approval Never Arrives
- Incoming email might be stuck in SPAM
- SMTP credentials might be wrong
- Check SMTP_HOST and SMTP_PASSWORD in `.env`

### Command Timeout
- Task took >30 seconds
- Increase `CLI_TIMEOUT` in `.env`
- Check `logs/` for hung processes

## Limitations & Future Work

### Current Limitations
- No distributed execution (single machine only)
- No rate limiting on email processing
- No concurrent task execution
- Claude API calls have no timeout

### Future Enhancements
- [ ] Task queuing with priority
- [ ] Concurrent task execution
- [ ] Rate limiting
- [ ] Web UI for task management
- [ ] Webhook support
- [ ] Task history/analytics
- [ ] Multi-user support

## Database Schema

### tasks table
```sql
id (PK), email_from, subject, body, status, 
created_at, started_at, completed_at, result, error
```

### approvals table
```sql
id (PK), task_id (FK), question, response,
approval_requested_at, response_at, reminder_sent_at
```

### logs table
```sql
id (PK), task_id (FK), message, timestamp, severity
```

## Development

### Build
```bash
npm run build       # Compile TypeScript
npm run lint        # Check code style
```

### Testing
```bash
npm test            # Run test suite
```

### Debugging
```bash
LOG_LEVEL=debug npm start
```

## License

MIT - See LICENSE file

## Support

For issues, feature requests, or security vulnerabilities:

1. Check the logs in `logs/`
2. Review the configuration in `.env`
3. Read the security guidelines above
4. Report issues with full task context and error messages

---

**Built with Claude & Anthropic SDK**
