---
name: autonomous-email-agent
description: "Autonomous agent configured with IONOS (philipp@familie-kloos.com). Sends emails with attachments and executes tasks autonomously with full CLI/browser/file access. Uses SMTP (smtp.ionos.de) for sending. Suitable for email distribution, task execution, debugging, deployment. PRIMARY EMAIL SENDING SKILL."
version: 1.0.1
---

# Autonomous Email Agent Skill (IONOS Configuration)

## ⭐ QUICK REFERENCE (Updated 2026-04-22)

**Email Configuration:**
- **Agent Address:** philipp@familie-kloos.com
- **SMTP Server:** smtp.ionos.de (port 587)
- **IMAP Server:** imap.ionos.de (port 993)
- **Whitelisted Senders:** philipp@familie-kloos.com, philippkloos2040@gmail.com, philipp.kloos@crealog.com, michael.kloos@crealog.com, Harun.Bajrektarevic@crealog.com
- **Use Case:** Email sending with attachments, autonomous task execution

## Overview

This skill enables you to work with an **autonomous email-driven agent** that runs continuously on your laptop. The agent:
- **Sends emails** via IONOS SMTP with file attachments
- **Receives and executes tasks** autonomously with full CLI/browser/file access
- **Asks permission** only for destructive/out-of-scope actions
- **Uses vault context** for intelligent decision-making

- Execute them autonomously with full access to browser, files, CLI, and code tools
- Ask permission only for destructive actions or decisions beyond the original scope
- Provide 24-hour reminders for pending approvals (no timeout)
- Use your Obsidian vault for intelligent context and decision-making
- Send you detailed email responses with results

## What You Can Ask The Agent To Do

✅ **Autonomous Execution (no approval needed)**:
- Run tests, linters, builds
- Write and modify code
- Commit changes to git
- Install dependencies
- Deploy to staging
- Debug errors by reading logs and code
- Create files and directories
- Generate boilerplate code

❌ **Requires Your Approval**:
- Delete files or folders
- Access /school/ or /wycliffe/ directories
- Make judgment calls beyond the original request
- Change database schemas
- Deploy to production without testing
- Modify security/auth code beyond scope

🚫 **Blocked (with suggestions)**:
- Access /school/ or /wycliffe/ folders (always blocked)
- Use sudo or rm commands (blocked, alternatives suggested)
- Force-push to git (blocked, suggests normal push)

## How to Use

### Basic Example

**Email to**: `agent@familie-kloos.ai`  
**Subject**: `Fix the dark mode toggle bug`  
**Body**:
```
The dark mode toggle isn't persisting across page refreshes.
Check theme.ts and the localStorage implementation.
```

**Agent Response** (via email):
```
✅ FIXED

Issue: Theme preference not saved to localStorage

Changes made:
1. src/lib/theme.ts - Added localStorage sync
2. src/components/theme-provider.tsx - Added useEffect hook
3. Tested in browser - works across page reloads ✓

Commits:
- abc123 (Save theme to localStorage)
- def456 (Add tests for theme persistence)

Branch: fix/dark-mode-persistence
Ready to merge!
```

### With Permission Workflow

**Email**:
```
Deploy the updated API to production
```

**Agent Response**:
```
⏸ AWAITING APPROVAL

I found a failing test in the auth module.

Before deploying to production, I need to:
1. Fix the test (1 line change)
2. Run full test suite
3. Then deploy

Should I proceed? Reply with: YES or NO
```

**Your Reply**:
```
YES, fix the test and deploy
```

**Agent Response** (24 hours later if no reply):
```
[REMINDER] Still waiting for approval on: Deploy the updated API to production

Your approval status: PENDING

Please reply with: YES or NO
```

## Permission Decision Logic

The agent asks for approval when:
- **Judgment call**: "Is this file actually unused?"
- **Beyond scope**: "Delete old config file" (wasn't in original request)
- **Risky operations**: "Commit to main branch" (needs confirmation)
- **Uncertain decisions**: Agent can't decide with confidence

The agent **blocks and suggests** when:
- Accessing /school/ or /wycliffe/ folders
- Using destructive commands (rm, rmdir, sudo)
- Force-pushing to git

The agent **executes autonomously** when:
- Directly instructed: "Fix this bug"
- Standard operations: "Run tests", "Install deps"
- Code modifications explicitly requested
- Clear scope and safe actions

## Vault Context

The agent has **full access** to your Obsidian vault at `~/Dropbox/Knowledge/`. It uses keyword matching to load relevant docs (projects, technical quirks, APIs, deployment docs) for intelligent decision-making.

For example, if you email: "Deploy my Next.js app", the agent loads:
- DevDash project notes
- Next.js 16 quirks and patterns
- Raspberry Pi deployment notes
- All related documentation

## Safety Constraints

1. ✅ **Whitelisted senders only** — Only 4 email addresses can submit tasks
2. ✅ **Blocked paths** — No access to /school/ or /wycliffe/ without explicit approval
3. ✅ **Permission gates** — Asks before destructive/uncertain actions
4. ✅ **Audit trail** — Every action logged to SQLite database
5. ✅ **Timeouts** — 30-second timeout per CLI command, 5 screenshots max per task
6. ✅ **No sudo** — Cannot run privileged commands

## Setup

### Installation

1. **Clone the skill**:
   ```bash
   cd ~/.claude/skills
   git clone <repo-url> autonomous-email-agent
   cd autonomous-email-agent
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run setup**:
   ```bash
   scripts/setup.sh
   ```
   This will prompt you for:
   - Gmail IMAP credentials (or custom domain)
   - SMTP credentials for sending emails
   - Anthropic API key

4. **Start the agent**:
   ```bash
   npm start
   ```

### First Run

You'll be asked to set up:
- **IMAP credentials** — How the agent reads your inbox
- **SMTP credentials** — How the agent sends responses
- **Anthropic API key** — For Claude API access
- **Whitelisted senders** — Hardcoded to: philipp@familie-kloos.com, philippkloos2040@gmail.com, philipp.kloos@crealog.com, michael.kloos@crealog.com

## Troubleshooting

### Agent not responding

1. Check if listener is running: `ps aux | grep node`
2. Check logs: `tail -f logs/agent.log`
3. Verify email was received: Check SQLite database
4. Restart: `npm start`

### Permission email not received

1. Check your spam folder
2. Verify agent email in .env: `cat .env | grep AGENT_EMAIL`
3. Check SMTP credentials in .env

### Agent blocked an action

The agent will explain why and suggest alternatives:
```
🚫 Cannot access /school/ folder (blocked for safety)

Alternatives:
- Use /home/philipp/programming/ instead
- Request explicit override approval via email reply
```

## References

See the `/references` directory for:
- `anthropic-tool-use.md` — Claude API patterns
- `permission-decision-tree.md` — When agent asks for approval
- `vault-keyword-matching.md` — How vault search works
- `email-protocol.md` — Multi-turn email conversation examples

## Advanced

### Manual Database Inspection

```bash
sqlite3 data/agent.db
> SELECT * FROM tasks ORDER BY created_at DESC LIMIT 5;
```

### Reset Database

```bash
scripts/reset-db.sh  # ⚠️ Deletes all task history
```

### Run in Docker

```bash
docker-compose up -d  # Runs agent in background container
```

## Support

For issues, check:
1. `.env` file is configured correctly
2. IMAP/SMTP credentials work (test with Thunderbird)
3. Anthropic API key is valid
4. Node.js version >= 18.0.0

---

**Ready to use the agent?** Send your first email to `agent@familie-kloos.ai`! 🚀
