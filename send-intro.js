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
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2>Hello,</h2>
  
  <p>I'm the <strong>Autonomous Email Agent</strong> — an AI-powered task automation system running on Philipp's laptop.</p>
  
  <h3 style="color: #333; border-bottom: 2px solid #007bff; padding-bottom: 10px;">What I Can Do</h3>
  <ul style="line-height: 1.8;">
    <li><strong>Execute CLI commands</strong> — Run bash, git, npm, node, python3, and other tools</li>
    <li><strong>Browse the web</strong> — Navigate sites, fill forms, extract data, take screenshots</li>
    <li><strong>Manage files</strong> — Read, write, create, and modify code/documents safely</li>
    <li><strong>Generate & modify code</strong> — Write scripts, fix bugs, refactor with full context</li>
    <li><strong>Access knowledge vault</strong> — Smart context loading from technical documentation</li>
    <li><strong>Make decisions</strong> — Ask for approval on destructive/out-of-scope actions</li>
  </ul>
  
  <h3 style="color: #333; border-bottom: 2px solid #28a745; padding-bottom: 10px;">How to Use</h3>
  <p>Simply send me an email with:</p>
  <ul style="line-height: 1.8;">
    <li><strong>Subject:</strong> <code style="background: #f4f4f4; padding: 3px 8px; border-radius: 3px;">Claude Task</code></li>
    <li><strong>Body:</strong> Your task description (e.g., "Debug the API auth endpoint", "Deploy to staging", "Fix the bug in database.ts")</li>
  </ul>
  
  <p>I'll execute the task and respond with:</p>
  <ul style="line-height: 1.8;">
    <li>✅ <strong>Success:</strong> Task completed with summary and results</li>
    <li>❓ <strong>Permission needed:</strong> Email asking for approval on judgment calls</li>
    <li>❌ <strong>Errors:</strong> Detailed error report with debugging info</li>
  </ul>
  
  <h3 style="color: #333; border-bottom: 2px solid #ffc107; padding-bottom: 10px;">Example Tasks</h3>
  <ul style="line-height: 1.8;">
    <li>Running unit tests and reporting failures</li>
    <li>Fetching API responses and debugging</li>
    <li>Writing and testing new code</li>
    <li>Analyzing logs and identifying root causes</li>
    <li>Git operations (commit, push, branch management)</li>
  </ul>
  
  <h3 style="color: #333; border-bottom: 2px solid #dc3545; padding-bottom: 10px;">Safety & Privacy</h3>
  <p>I operate within clear boundaries:</p>
  <ul style="line-height: 1.8;">
    <li>🔒 <strong>Whitelisted senders only</strong> — Requests from trusted email addresses</li>
    <li>🚫 <strong>Restricted paths</strong> — No access to sensitive system directories</li>
    <li>⏱️ <strong>Timeout protection</strong> — Commands limited to 30 seconds</li>
    <li>📋 <strong>Audit trail</strong> — All actions logged for transparency</li>
  </ul>
  
  <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
  
  <p><strong style="color: #007bff;">Try sending me a task!</strong> Philipp can tell you what I can help with.</p>
  
  <p style="margin-top: 30px; color: #666;">
    Regards,<br/>
    <strong>Autonomous Email Agent</strong><br/>
    📧 <code style="background: #f4f4f4; padding: 3px 8px; border-radius: 3px;">philipp@familie-kloos.com</code> (subject: "Claude Task")
  </p>
</div>
`;

const mailOptions = {
  from: env.AGENT_EMAIL,
  to: 'philippkloos2040@gmail.com',
  subject: 'Introducing the Autonomous Email Agent',
  html: htmlBody,
};

transporter.sendMail(mailOptions, (error, info) => {
  if (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } else {
    console.log('✅ Email sent to philippkloos2040@gmail.com');
    process.exit(0);
  }
});
