# How Claude Code Accesses This Skill

## Skill Definition

This project is published as a **Claude Code Skill** - a standalone tool available to Claude Code users.

### SKILL.md - Skill Registration

The skill is defined in `SKILL.md`:

```yaml
---
name: autonomous-email-agent
description: "Email-driven autonomous agent with full CLI/browser/file access"
version: 1.0.0
---
```

**Trigger Phrases** (users say):
- "send email to agent"
- "task for agent"
- "email agent to"
- "agent can you"
- "ask the agent to"

When a user mentions any trigger phrase in Claude Code, the skill activates.

---

## How It Works in Claude Code

### 1. User Invokes Skill

```
User: "Send email to agent to fix the login bug"
       ↓
Claude Code detects trigger phrase
       ↓
Skill "autonomous-email-agent" activated
```

### 2. Skill Receives Context

Claude Code passes:
- **Task description** - What the user asked
- **User's context** - Current project, environment
- **Vault access** - Knowledge base integration

### 3. Agent Executes

The skill:
1. **Converts text → email task** (via IMAP)
2. **Runs Claude agentic loop** (with tool access)
3. **Returns results** (via email response)

### 4. Results Back to User

```
Agent Response Email
       ↓
Claude Code parses response
       ↓
User sees: "✅ Fixed! Commit: abc123"
```

---

## Architecture: How Claude Code Calls This Skill

```
Claude Code Interface
    ↓
Trigger Phrase Detection
    ↓
Skill Loader (loads SKILL.md)
    ↓
Execute: npm run setup + npm start
    ↓
Agent Process (24/7 listening)
    ↓
Email Inbox (IMAP polling)
    ↓
Claude API (agentic loop)
    ↓
Tools: Browser, Files, CLI, Code
    ↓
Email Response (SMTP sending)
    ↓
User sees result in Claude Code
```

---

## File Structure for Skill Discovery

```
~/.claude/skills/
└── autonomous-email-agent/           # Skill directory name
    ├── SKILL.md                       # ← Skill registration (required)
    ├── README.md                      # Usage documentation
    ├── package.json                   # Node.js project
    ├── scripts/
    │   ├── setup.sh                   # Bash setup
    │   ├── interactive-setup.js       # Modern setup (NEW)
    │   └── start.sh                   # Startup script
    ├── src/                           # Source code
    └── .git/                          # Version control
```

**Key File**: `SKILL.md` defines the skill name, version, and trigger phrases.

---

## How Users Access It

### Method 1: Claude Code Web/Desktop
```
User types: "Ask the agent to deploy the app"
            ↓
Claude Code: "I'll use the autonomous-email-agent skill for that"
            ↓
Skill automatically runs setup + agent
```

### Method 2: CLI (Direct)
```bash
# Users can also run directly
cd ~/.claude/skills/autonomous-email-agent
npm run setup    # Interactive wizard
npm start        # Start agent
```

### Method 3: From GitHub
```bash
# Clone and deploy
git clone https://github.com/elliotuser/autonomous-email-agent.git
cd autonomous-email-agent
npm run setup
npm start
```

---

## Claude Code Features Used

This skill leverages:

### 🔧 Tool Use
- **Claude API tool calling** - Browser, files, CLI, code tools
- **Streaming responses** - Real-time feedback
- **Function calling** - Structured tool execution

### 📦 Context Integration
- **Vault/Knowledge Base** - Wiki-search integration
- **Environment detection** - Reads local .env
- **Project context** - Understands user's workspace

### 🔐 Security
- **Permission gating** - Asks for risky actions
- **Whitelisted execution** - Only safe commands
- **Audit logging** - Full trail in SQLite

### ⚙️ Integration Points
- **Email interface** - IMAP/SMTP for multi-turn
- **Database access** - SQLite for state
- **Filesystem access** - Read/write with constraints
- **CLI execution** - Bash, git, npm, python3

---

## When Claude Code Calls the Skill

### Automatic Trigger (in conversation)
```
User: "Can you send a task to the agent to..."
      ↓
Claude Code detects trigger + context
      ↓
Skill activates automatically
      ↓
Agent processes + responds
```

### Manual Trigger (slash command)
```
/autonomous-email-agent
↓
Skill loads from ~/.claude/skills/
↓
Agent starts
```

---

## What Claude Code Can Request From This Skill

```
Request → Agent Processing → Response
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"Debug this bug"
  ↓
  Agent: Browser + CLI tools
  ↓
  "Fixed! See commit abc123"

"Deploy to staging"
  ↓
  Agent: CLI tool (git, npm, bash)
  ↓
  "Deployed! URL: ..."

"Write a test for this"
  ↓
  Agent: Code tool + Browser
  ↓
  "Created test file + verified"

"What's in the vault about auth?"
  ↓
  Agent: Vault loader
  ↓
  "Found 3 docs on authentication"
```

---

## Setup Process for Claude Code Users

When user invokes skill for first time:

1. **Detect trigger phrase** → "send task to agent"
2. **Load SKILL.md** → Get skill definition
3. **Check if configured** → Look for .env file
4. **If not configured**:
   - Offer: `npm run setup` (interactive wizard)
   - Prompt: IMAP, SMTP, API key, senders
   - Save: .env (secure, excluded from git)
5. **Start agent** → `npm start` (background)
6. **Monitor** → Check logs for success

---

## Files Claude Code Expects

| File | Purpose |
|------|---------|
| `SKILL.md` | Skill registration + metadata |
| `README.md` | User documentation |
| `package.json` | Dependencies + scripts |
| `scripts/setup.sh` or `.js` | Configuration wizard |
| `src/index.ts` | Entry point (for build) |
| `.env.example` | Config template |
| `.gitignore` | Protect secrets |

---

## Security: How Claude Code Trusts This Skill

✅ **No network access** (except email + Claude API)  
✅ **Constrained file access** (whitelist/blacklist)  
✅ **Whitelisted commands** (no sudo, rm, etc.)  
✅ **Permission gates** (asks for risky actions)  
✅ **Audit trail** (SQLite logging)  
✅ **Secrets isolated** (.env not in git)  

→ Claude Code can safely delegate to this skill

---

## Environment Variables Required

For Claude Code to use this skill, users must set:

```bash
# Via interactive setup.js (recommended):
npm run interactive-setup

# Or manually in .env:
IMAP_USER=your-email@gmail.com
IMAP_PASSWORD=app-password
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=app-password
AGENT_EMAIL=agent@example.com
ANTHROPIC_API_KEY=sk-ant-...
WHITELISTED_SENDERS=user1@example.com,user2@example.com
```

---

## Example: Claude Code → Skill → Agent Flow

```
Claude Code User Types:
  "Send email to agent to fix the null pointer error in auth.ts"
  
  ↓ CLAUDE CODE DETECTS TRIGGER
  
Claude Code Activates Skill:
  1. Loads SKILL.md
  2. Checks ~/.claude/skills/autonomous-email-agent/
  3. Verifies .env exists
  4. Runs: npm start
  
  ↓ SKILL RUNS AGENT
  
Agent Processes Email:
  1. IMAP poll: "Fix null pointer..."
  2. Claude API: Tool use (browser, code, CLI)
  3. Executes: Read file, find bug, fix, test
  4. SMTP: Send response email
  
  ↓ AGENT RESPONDS
  
Claude Code Shows Result:
  ✅ Fixed! 
  - Added null check on line 45
  - Tests pass
  - Commit: abc123def456
  
  ↓ USER SEES RESULT
  
User: "Great! Deploy that"
  ↓ (Another trigger phrase → agent runs again)
```

---

## Conclusion

**Claude Code treats this skill as a first-class tool:**

- **Discoverable** via SKILL.md + trigger phrases
- **Installable** via git clone → npm install → npm setup
- **Executable** as background service (email-driven)
- **Trusting** via security constraints + audit trail
- **Capable** of autonomous task execution

**When user says trigger phrase** → Claude Code automatically:
1. Loads the skill
2. Ensures configuration
3. Starts the agent
4. Returns results from emails

→ **Seamless integration** between Claude Code UI and autonomous agent backend

