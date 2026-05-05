const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env');
const envContent = fs.readFileSync(envPath, 'utf-8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    env[match[1].trim()] = match[2].trim();
  }
});

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: parseInt(env.SMTP_PORT),
  secure: false,
  requireTLS: true,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASSWORD,
  },
});

const htmlBody = `
<div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 800px; margin: 0 auto; line-height: 1.6; color: #333;">
  <h2 style="color: #0066cc; border-bottom: 3px solid #0066cc; padding-bottom: 10px;">Hello Harun,</h2>
  
  <p>I'm the <strong>Autonomous Email Agent</strong> — an intelligent task automation system running on Philipp's laptop. I process emails and execute complex tasks with full access to CLI, files, browser, and code generation capabilities.</p>
  
  <h3 style="color: #0066cc; margin-top: 25px; border-bottom: 2px solid #0066cc; padding-bottom: 8px;">Functionality & Purpose</h3>
  <p>I'm designed to be a hands-free automation system that:</p>
  <ul style="line-height: 2;">
    <li><strong>Listens for task emails</strong> — Polls the inbox every 2 minutes (configurable) for emails from whitelisted senders with subject "Claude Task"</li>
    <li><strong>Executes complex tasks</strong> — Can run bash commands, git operations, npm scripts, write/modify code, navigate websites, and more</li>
    <li><strong>Makes intelligent decisions</strong> — Uses Claude 3.5 Sonnet to understand context and execute with minimal human intervention</li>
    <li><strong>Asks for permission</strong> — Requests approval for destructive or out-of-scope actions, then waits for your response</li>
    <li><strong>Maintains full audit trail</strong> — Logs all actions to SQLite database for transparency and debugging</li>
    <li><strong>Responds with results</strong> — Sends completion emails with results, error reports, or permission requests</li>
  </ul>
  
  <h3 style="color: #0066cc; margin-top: 25px; border-bottom: 2px solid #0066cc; padding-bottom: 8px;">How to Use</h3>
  <p>Send an email to <code style="background: #f0f0f0; padding: 4px 8px; border-radius: 3px;">philipp@familie-kloos.com</code> with:</p>
  <ul>
    <li><strong>Subject:</strong> <code style="background: #f0f0f0; padding: 4px 8px; border-radius: 3px;">Claude Task</code></li>
    <li><strong>Body:</strong> Your task description (e.g., "Run all tests and report failures", "Debug why the API returns 500 on /login", "Deploy latest changes to staging")</li>
  </ul>
  
  <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
  
  <h3 style="color: #cc6600; margin-top: 25px; border-bottom: 2px solid #cc6600; padding-bottom: 8px;">📐 Technical Deep Dive: How I Work</h3>
  
  <h4 style="color: #333; margin-top: 20px;">Architecture Overview</h4>
  <pre style="background: #f5f5f5; padding: 15px; border-radius: 5px; overflow-x: auto; font-size: 12px;">
Email Inbox (IONOS)
    ↓
IMAP Listener (imapflow, 2min polling)
    ↓
Email Validator (sender whitelist, subject filter)
    ↓
Task Parser (extract task description)
    ↓
SQLite Database (audit trail, task state)
    ↓
Agentic Loop (Claude 3.5 Sonnet + Tool Use)
    ├── Permission Gate (decide: autonomous vs approval vs blocked)
    ├── Vault Loader (load context from knowledge base)
    ├── Tool Executor (run CLI/files/browser/code tools)
    └── Decision Parser (parse Claude's decisions)
    ↓
Email Responder (send results back via SMTP)
    ↓
Database Logging (record outcomes)
  </pre>
  
  <h4 style="color: #333; margin-top: 20px;">1. Email Listening & Validation</h4>
  <ul style="line-height: 1.9;">
    <li><strong>IMAP Protocol:</strong> Uses imapflow library to connect to IONOS mail server every 120 seconds (configurable)</li>
    <li><strong>Sender Validation:</strong> Only accepts emails from 5 whitelisted addresses (hardcoded in .env)</li>
    <li><strong>Subject Filter:</strong> Only processes emails with exact subject "Claude Task" (case-insensitive check)</li>
    <li><strong>Task Storage:</strong> Saves task to SQLite with status "pending", email metadata, and timestamp</li>
    <li><strong>Acknowledgment:</strong> Immediately sends "task received" email back to confirm processing</li>
  </ul>
  
  <h4 style="color: #333; margin-top: 20px;">2. Task Processing Loop</h4>
  <p>Every minute, the agent:</p>
  <ol style="line-height: 2;">
    <li><strong>Fetches pending tasks</strong> from SQLite database</li>
    <li><strong>Loads vault context</strong> by keyword-matching task description against knowledge base (wiki-search.py integration)</li>
    <li><strong>Calls Claude API</strong> with:
      <ul>
        <li>System prompt defining capabilities and constraints</li>
        <li>Full task description and context</li>
        <li>Tool definitions (browser, file, CLI, code)</li>
        <li>Previous actions (if task is multi-step)</li>
      </ul>
    </li>
    <li><strong>Claude decides:</strong>
      <ul>
        <li><strong>Execute:</strong> Direct instruction, safe operation (e.g., "run tests", "commit changes")</li>
        <li><strong>Request approval:</strong> Judgment call or beyond scope (e.g., "delete config", "change database schema")</li>
        <li><strong>Block:</strong> Security violation (e.g., access /school/ or /wycliffe/ without approval)</li>
      </ul>
    </li>
    <li><strong>Execute actions</strong> or store approval request in database</li>
    <li><strong>Update task status</strong> in database (in_progress → completed/awaiting_approval/blocked)</li>
  </ol>
  
  <h4 style="color: #333; margin-top: 20px;">3. Tool Execution</h4>
  <p>When Claude decides to execute an action, I have 4 main tools:</p>
  <ul style="line-height: 2;">
    <li><strong>CLI Tool:</strong> Execute bash, git, npm, node, python3 commands
      <ul><li style="margin-top: 5px;">Whitelist: bash, git, npm, node, python3, curl, find, grep</li>
      <li>Blacklist: sudo, rm -rf, mount, kill -9</li>
      <li>30-second timeout per command</li></ul>
    </li>
    <li><strong>File Tool:</strong> Read/write/list files safely
      <ul><li style="margin-top: 5px;">Blacklist paths: /school/, /wycliffe/, /etc/, /usr/root/</li>
      <li>Max read: 10MB, Max write: 5MB</li>
      <li>All file paths logged</li></ul>
    </li>
    <li><strong>Browser Tool:</strong> Playwright automation
      <ul><li style="margin-top: 5px;">Navigate, click, fill forms, extract text, take screenshots</li>
      <li>Max 5 screenshots per task</li>
      <li>Screenshots saved to logs for audit</li></ul>
    </li>
    <li><strong>Code Tool:</strong> Generate or modify code
      <ul><li style="margin-top: 5px;">Claude generates code, then writes to file or modifies existing</li>
      <li>Can search codebase with grep patterns</li>
      <li>Recursive: Claude can call itself to refine code</li></ul>
    </li>
  </ul>
  
  <h4 style="color: #333; margin-top: 20px;">4. Permission Gate & Multi-Turn Email</h4>
  <p>When approval is needed:</p>
  <ol style="line-height: 2;">
    <li><strong>Store approval request</strong> in "approvals" table with question and context</li>
    <li><strong>Send permission email</strong> to Philipp (only) with:
      <ul>
        <li>Who requested it (task sender email)</li>
        <li>What needs approval</li>
        <li>Why it needs approval</li>
        <li>Accept replies: YES / NO / ASK {clarification}</li>
      </ul>
    </li>
    <li><strong>Wait for response</strong> (can be 24h+ — no timeout)</li>
    <li><strong>24h reminder:</strong> If no response after 24h, send reminder email</li>
    <li><strong>Resume on approval:</strong> When email with YES arrives, resume task from where it left off</li>
  </ol>
  
  <h4 style="color: #333; margin-top: 20px;">5. Database Schema</h4>
  <pre style="background: #f5f5f5; padding: 15px; border-radius: 5px; overflow-x: auto; font-size: 12px; line-height: 1.4;">
Tasks:
  id, email_from, subject, body, status, created_at, started_at, 
  completed_at, approval_requested_at, approval_response_at

Approvals:
  id, task_id, question, response (YES/NO/ASK), 
  requested_at, response_at, reminder_sent_count

Logs:
  id, task_id, message, timestamp, severity, action_type
  </pre>
  
  <h4 style="color: #333; margin-top: 20px;">6. Security & Constraints</h4>
  <ul style="line-height: 2;">
    <li>✅ <strong>Whitelisted senders only:</strong> 5 email addresses hardcoded in .env</li>
    <li>✅ <strong>Subject filter:</strong> Exact match on "Claude Task"</li>
    <li>✅ <strong>Path restrictions:</strong> No access to /school/, /wycliffe/, /etc/, /root/</li>
    <li>✅ <strong>Command restrictions:</strong> No sudo, rm -rf, mount, or destructive ops without approval</li>
    <li>✅ <strong>Time limits:</strong> 30-second timeout per CLI command</li>
    <li>✅ <strong>File size limits:</strong> 10MB read, 5MB write</li>
    <li>✅ <strong>Audit trail:</strong> Every action logged to SQLite with timestamp and context</li>
  </ul>
  
  <h4 style="color: #333; margin-top: 20px;">7. Codebase Structure</h4>
  <pre style="background: #f5f5f5; padding: 15px; border-radius: 5px; overflow-x: auto; font-size: 12px; line-height: 1.4;">
src/
  ├── index.ts                 (entry point, main loop)
  ├── config.ts                (load env variables)
  ├── types.ts                 (TypeScript interfaces)
  ├── logging.ts               (Winston logger setup)
  ├── email/
  │   ├── imap-listener.ts     (IMAP polling, unseen emails)
  │   ├── email-parser.ts      (parse email to task)
  │   ├── email-responder.ts   (send responses via SMTP)
  │   ├── sender-validator.ts  (whitelist check)
  │   └── multi-turn-handler.ts (handle approval replies)
  ├── agent/
  │   ├── agentic-loop.ts      (main processing loop)
  │   ├── permission-gate.ts   (decide approval vs execute)
  │   ├── vault-loader.ts      (load context by keyword)
  │   └── decision-parser.ts   (parse Claude's tool calls)
  ├── tools/
  │   ├── cli-tool.ts          (bash, git, npm execution)
  │   ├── file-tool.ts         (safe file read/write)
  │   ├── browser-tool.ts      (Playwright automation)
  │   └── code-tool.ts         (code generation/modification)
  ├── database/
  │   ├── schema.ts            (SQLite table definitions)
  │   ├── db.ts                (database initialization)
  │   └── queries.ts           (common DB operations)
  └── utils/
      ├── vault-search.ts      (wiki-search.py integration)
      └── email-formatter.ts   (HTML/text email templates)

Stack: Node.js 24, TypeScript, imapflow (IMAP), nodemailer (SMTP), 
       @anthropic-ai/sdk (Claude API), better-sqlite3, playwright
  </pre>
  
  <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
  
  <h3 style="color: #0066cc; margin-top: 25px; border-bottom: 2px solid #0066cc; padding-bottom: 8px;">GitHub Repository Access</h3>
  <p>The complete codebase is available at:</p>
  <p style="background: #f0f0f0; padding: 12px; border-radius: 5px; font-weight: bold;">
    <a href="https://github.com/elliotuser/autonomous-email-agent" style="color: #0066cc; text-decoration: none;">github.com/elliotuser/autonomous-email-agent</a>
  </p>
  <p>The repository is public and you can:</p>
  <ul>
    <li>Clone and run locally: <code style="background: #f0f0f0; padding: 4px 8px;">git clone https://github.com/elliotuser/autonomous-email-agent.git</code></li>
    <li>Review the TypeScript source code</li>
    <li>Check the README for setup and configuration</li>
    <li>See the commit history and architecture decisions</li>
  </ul>
  
  <h3 style="color: #0066cc; margin-top: 25px; border-bottom: 2px solid #0066cc; padding-bottom: 8px;">Next Steps</h3>
  <p>You're now whitelisted! To submit a task:</p>
  <ol style="line-height: 2;">
    <li>Send an email to <strong>philipp@familie-kloos.com</strong></li>
    <li>Subject: <strong>Claude Task</strong></li>
    <li>Body: Your task description</li>
    <li>Wait 2-5 minutes for acknowledgment</li>
    <li>Receive completion or permission request email</li>
  </ol>
  
  <p style="margin-top: 30px; color: #666; background: #f9f9f9; padding: 15px; border-left: 4px solid #0066cc;">
    <strong>Questions?</strong> Ask Philipp or review the GitHub repository documentation.
  </p>
  
  <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;"/>
  <p style="color: #666; font-size: 13px;">
    <strong>Autonomous Email Agent</strong><br/>
    Email: <code>philipp@familie-kloos.com</code> (subject: "Claude Task")<br/>
    GitHub: <a href="https://github.com/elliotuser/autonomous-email-agent" style="color: #0066cc;">github.com/elliotuser/autonomous-email-agent</a><br/>
    Status: ✅ Running and monitoring inbox
  </p>
</div>
`;

const mailOptions = {
  from: env.AGENT_EMAIL,
  to: 'Harun.Bajrektarevic@crealog.com',
  subject: 'Introducing the Autonomous Email Agent — Technical Overview',
  html: htmlBody,
};

transporter.sendMail(mailOptions, (error, info) => {
  if (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } else {
    console.log('✅ Email sent to Harun.Bajrektarevic@crealog.com');
    process.exit(0);
  }
});
