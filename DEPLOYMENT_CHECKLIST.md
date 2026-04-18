# Deployment Checklist

## Pre-Deployment (Development Complete ✓)

- [x] Source code complete (18 TypeScript modules)
- [x] Security audit complete (9 critical issues fixed)
- [x] Configuration externalized (.env based)
- [x] Setup wizard created (interactive setup.sh)
- [x] Documentation complete (README, SECURITY_AUDIT.md, etc)
- [x] Git repository initialized
- [x] .gitignore configured (excludes secrets)
- [x] All secrets removed from source code

## Installation Steps

```bash
# 1. Clone/obtain the project
git clone <repo-url> autonomous-email-agent
cd autonomous-email-agent

# 2. Run setup wizard (one-time)
npm run setup
# This will prompt for:
# - IMAP credentials (incoming email)
# - SMTP credentials (outgoing email)
# - Claude API key
# - Whitelisted sender emails
# - Optional: Resource limits

# 3. Install dependencies
npm install

# 4. Build TypeScript
npm run build

# 5. Verify build succeeded
ls -la dist/
# Should have .js and .d.ts files
```

## Post-Installation

- [ ] Test configuration:
  ```bash
  # Create a test task email
  # Send to the AGENT_EMAIL address with a simple task
  # Wait 2-3 minutes for polling cycle
  # Check logs: tail -f logs/agent.log
  ```

- [ ] Verify database:
  ```bash
  npm run build  # Ensures DB init
  sqlite3 data/agent.db ".tables"
  # Should show: approvals, logs, tasks
  ```

- [ ] Start the agent:
  ```bash
  npm start
  # Should show: "Starting agent listener..."
  # Logs appear in logs/agent.log
  ```

## Running 24/7

### Option A: Simple (Manual Management)
```bash
npm start
# Ctrl+C to stop
# Restart manually as needed
```

### Option B: With PM2 (Recommended)
```bash
npm install -g pm2
pm2 start dist/index.js --name "email-agent"
pm2 startup
pm2 save

# Monitor:
pm2 log email-agent
pm2 monit
```

### Option C: Systemd Service
Create `/etc/systemd/system/email-agent.service`:
```ini
[Unit]
Description=Autonomous Email Agent
After=network.target

[Service]
Type=simple
User=<your-user>
WorkingDirectory=/path/to/autonomous-email-agent
ExecStart=/usr/bin/node dist/index.js
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

Then:
```bash
systemctl enable email-agent
systemctl start email-agent
systemctl status email-agent
```

### Option D: Docker
```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY . .

RUN npm install
RUN npm run build

EXPOSE 0
CMD ["node", "dist/index.js"]
```

```bash
docker build -t email-agent .
docker run -d \
  --env-file .env \
  -v $(pwd)/data:/app/data \
  -v $(pwd)/logs:/app/logs \
  --name email-agent \
  email-agent
```

## Health Checks

### Daily Checklist
- [ ] Agent process running
- [ ] Latest log shows no errors (last 24h)
- [ ] Database file exists and has content
- [ ] No pending approvals older than 24h

### Weekly
- [ ] Backup database: `cp data/agent.db data/agent.db.backup`
- [ ] Review logs for unusual activity
- [ ] Check API usage/costs

### Monthly
- [ ] Update Node.js if new LTS available
- [ ] Update npm dependencies: `npm update`
- [ ] Test email delivery (send test task)
- [ ] Rotate API key at Anthropic console

## Troubleshooting

### Agent Won't Start
```bash
# Check Node.js
node --version  # Should be v18+

# Check environment
cat .env | head -5

# Try in debug mode
LOG_LEVEL=debug npm start

# Check logs
tail -f logs/agent.log
```

### Emails Not Being Received
```bash
# Verify IMAP credentials
# 1. Test manually with IMAP client
# 2. Check whitelist: grep WHITELISTED_SENDERS .env
# 3. Check logs: grep "Email validated" logs/agent.log

# If using Gmail:
# - Verify app password (not regular password)
# - Check 2FA is enabled
# - Check if "Less secure app" is disabled
```

### Responses Not Being Sent
```bash
# Verify SMTP credentials
# Check: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD
# Logs should show: "sendMail..." messages

# Test SMTP connection:
telnet <SMTP_HOST> <SMTP_PORT>
```

### Database Errors
```bash
# Check DB file
ls -la data/agent.db
file data/agent.db  # Should be SQLite

# Verify schema
sqlite3 data/agent.db ".schema"

# Backup and reset if corrupted
cp data/agent.db data/agent.db.corrupted
rm data/agent.db
npm run build  # Re-creates schema
```

## Monitoring

### Log Files
```bash
# Real-time log
tail -f logs/agent.log

# Search for errors
grep "ERROR" logs/*.log

# Count by level
grep "INFO" logs/agent.log | wc -l
```

### Database Queries
```bash
# Running tasks
sqlite3 data/agent.db "SELECT id, subject, status FROM tasks WHERE status='in_progress';"

# Pending approvals
sqlite3 data/agent.db "SELECT id, task_id, question FROM approvals WHERE response IS NULL;"

# Recent errors
sqlite3 data/agent.db "SELECT * FROM logs WHERE severity='ERROR' ORDER BY id DESC LIMIT 5;"
```

### Process Monitoring
```bash
# Check if running
ps aux | grep "node dist/index.js"

# Memory usage
ps aux | grep index | awk '{print $6, $7}' # KB used

# CPU
top -p $(pgrep -f "node dist/index.js")
```

## Backup & Recovery

### Full Backup
```bash
tar czf email-agent-backup-$(date +%Y%m%d).tar.gz \
  data/agent.db \
  logs/ \
  .env
```

### Database Only
```bash
cp data/agent.db data/backups/agent-$(date +%Y%m%d-%H%M%S).db
sqlite3 data/agent.db ".dump" > data/backups/agent.sql
```

### Recovery
```bash
# From backup
tar xzf email-agent-backup-20260418.tar.gz -C /restore/path

# Or restore database
cp data/backups/agent-20260418-120000.db data/agent.db
```

## Security Hardening

- [ ] Set restrictive file permissions:
  ```bash
  chmod 600 .env
  chmod 700 data/
  chmod 700 logs/
  ```

- [ ] Enable firewall (if applicable):
  ```bash
  # Only email ports needed (no HTTP/API exposed)
  ufw allow 993/tcp  # IMAP TLS
  ufw allow 587/tcp  # SMTP TLS
  ```

- [ ] Rotate credentials quarterly:
  ```bash
  # 1. Generate new Gmail app password
  # 2. Update .env
  # 3. Restart agent
  ```

- [ ] Audit whitelisted senders:
  ```bash
  grep WHITELISTED_SENDERS .env
  # Should only be trusted addresses
  ```

- [ ] Review logs for unauthorized attempts:
  ```bash
  grep "sender not whitelisted" logs/agent.log
  ```

## Performance Tuning

If agent is slow or timeouts occur:

1. **Increase CLI timeout** (if long builds):
   ```bash
   # In .env
   CLI_TIMEOUT=60000  # 60 seconds
   ```

2. **Increase file size limits** (if large files):
   ```bash
   # In .env
   MAX_READ_SIZE=52428800    # 50 MB
   MAX_WRITE_SIZE=26214400   # 25 MB
   ```

3. **Reduce IMAP poll frequency** (if hitting rate limits):
   - Modify `imap-listener.ts` polling interval

4. **Restart periodically** (if memory grows):
   ```bash
   # Add to crontab (daily 3 AM restart)
   0 3 * * * pm2 restart email-agent
   ```

## Sign-Off

- **Deployment Date**: ___________
- **Deployed By**: ___________
- **Server**: ___________
- **Initial Credentials Secured**: ☐
- **Backups Configured**: ☐
- **Monitoring Active**: ☐
- **Documentation Reviewed**: ☐

**Ready for Production**: ✓

