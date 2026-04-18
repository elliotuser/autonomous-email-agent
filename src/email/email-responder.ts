import * as nodemailer from 'nodemailer';
import { Config } from '../types';
import { logger } from '../logging';

let transporter: nodemailer.Transporter | null = null;

// HTML escape user-controlled content to prevent XSS in email HTML
function escapeHtml(text: string): string {
  if (typeof text !== 'string') {
    text = String(text);
  }
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function initializeEmailResponder(config: Config): void {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.password,
    },
  });

  logger.info('Email responder initialized');
}

export async function sendAcknowledgment(to: string, subject: string): Promise<void> {
  if (!transporter) {
    throw new Error('Email responder not initialized');
  }

  const message = {
    from: process.env.AGENT_EMAIL || 'agent@familie-kloos.ai',
    to,
    subject: `Re: ${subject}`,
    text: `
Task received: "${subject}"

I have received your email and have started processing the task.
You will receive an update when the task is complete.

If you need to provide additional instructions, reply to this email.

---
Autonomous Email Agent
agent@familie-kloos.ai
    `.trim(),
    html: `
<p>Task received: "<strong>${escapeHtml(subject)}</strong>"</p>
<p>I have received your email and have started processing the task.<br/>
You will receive an update when the task is complete.</p>
<p>If you need to provide additional instructions, reply to this email.</p>
<hr/>
<p>Autonomous Email Agent<br/>agent@familie-kloos.ai</p>
    `,
  };

  try {
    await transporter.sendMail(message);
    logger.info('Acknowledgment email sent', { to, subject });
  } catch (error) {
    logger.error('Failed to send acknowledgment email', { to, error });
    throw error;
  }
}

export async function sendApprovalRequest(
  to: string,
  taskId: number,
  subject: string,
  question: string,
  context: string
): Promise<void> {
  if (!transporter) {
    throw new Error('Email responder not initialized');
  }

  const message = {
    from: process.env.AGENT_EMAIL || 'agent@familie-kloos.ai',
    to,
    subject: `[Task #${taskId}] Permission required: ${subject}`,
    text: `
AWAITING YOUR APPROVAL

Task #${taskId}: ${subject}

Question:
${question}

Context:
${context}

Please reply to this email with one of:
- YES (approve the action)
- NO (reject the action)
- ASK <your question> (ask for clarification)

I will wait for your response. If you don't respond within 24 hours, I will send a reminder.

---
Autonomous Email Agent
agent@familie-kloos.ai
    `.trim(),
    html: `
<h2>⏸ AWAITING YOUR APPROVAL</h2>
<p><strong>Task #${taskId}:</strong> ${escapeHtml(subject)}</p>

<h3>Question:</h3>
<p>${escapeHtml(question)}</p>

<h3>Context:</h3>
<pre>${escapeHtml(context)}</pre>

<p>Please reply to this email with one of:</p>
<ul>
  <li><strong>YES</strong> (approve the action)</li>
  <li><strong>NO</strong> (reject the action)</li>
  <li><strong>ASK &lt;your question&gt;</strong> (ask for clarification)</li>
</ul>

<p>I will wait for your response. If you don't respond within 24 hours, I will send a reminder.</p>

<hr/>
<p>Autonomous Email Agent<br/>agent@famille-kloos.ai</p>
    `,
  };

  try {
    await transporter.sendMail(message);
    logger.info('Approval request email sent', { to, taskId });
  } catch (error) {
    logger.error('Failed to send approval request email', { to, taskId, error });
    throw error;
  }
}

export async function sendCompletion(
  to: string,
  taskId: number,
  subject: string,
  result: string
): Promise<void> {
  if (!transporter) {
    throw new Error('Email responder not initialized');
  }

  const message = {
    from: process.env.AGENT_EMAIL || 'agent@familie-kloos.ai',
    to,
    subject: `[Task #${taskId}] ✅ COMPLETED: ${subject}`,
    text: `
✅ TASK COMPLETED

Task #${taskId}: ${subject}

Result:
${result}

---
Autonomous Email Agent
agent@famille-kloos.ai
    `.trim(),
    html: `
<h2>✅ TASK COMPLETED</h2>
<p><strong>Task #${taskId}:</strong> ${escapeHtml(subject)}</p>

<h3>Result:</h3>
<pre>${escapeHtml(result)}</pre>

<hr/>
<p>Autonomous Email Agent<br/>agent@famille-kloos.ai</p>
    `,
  };

  try {
    await transporter.sendMail(message);
    logger.info('Completion email sent', { to, taskId });
  } catch (error) {
    logger.error('Failed to send completion email', { to, taskId, error });
    throw error;
  }
}

export async function sendError(to: string, taskId: number, subject: string, error: string): Promise<void> {
  if (!transporter) {
    throw new Error('Email responder not initialized');
  }

  const message = {
    from: process.env.AGENT_EMAIL || 'agent@familie-kloos.ai',
    to,
    subject: `[Task #${taskId}] ERROR: ${subject}`,
    text: `
TASK FAILED

Task #${taskId}: ${subject}

Error:
${error}

---
Autonomous Email Agent
agent@famille-kloos.ai
    `.trim(),
    html: `
<h2>TASK FAILED</h2>
<p><strong>Task #${taskId}:</strong> ${escapeHtml(subject)}</p>

<h3>Error:</h3>
<pre>${escapeHtml(error)}</pre>

<hr/>
<p>Autonomous Email Agent<br/>agent@famille-kloos.ai</p>
    `,
  };

  try {
    await transporter.sendMail(message);
    logger.info('Error email sent', { to, taskId });
  } catch (error) {
    logger.error('Failed to send error email', { to, taskId, error });
    throw error;
  }
}

export async function sendReminder(to: string, taskId: number, subject: string, hoursWaiting: number): Promise<void> {
  if (!transporter) {
    throw new Error('Email responder not initialized');
  }

  const message = {
    from: process.env.AGENT_EMAIL || 'agent@famille-kloos.ai',
    to,
    subject: `[REMINDER] Approval needed for Task #${taskId}: ${subject}`,
    text: `
[REMINDER] Still awaiting your approval

Task #${taskId}: ${subject}

Your approval status: PENDING (waiting for ${hoursWaiting} hours)

Please reply to this email with one of:
- YES (approve the action)
- NO (reject the action)
- ASK <your question> (ask for clarification)

---
Autonomous Email Agent
agent@famille-kloos.ai
    `.trim(),
    html: `
<h2>[REMINDER] Still awaiting your approval</h2>
<p><strong>Task #${taskId}:</strong> ${escapeHtml(subject)}</p>

<p><strong>Your approval status:</strong> PENDING (waiting for ${hoursWaiting} hours)</p>

<p>Please reply to this email with one of:</p>
<ul>
  <li><strong>YES</strong> (approve the action)</li>
  <li><strong>NO</strong> (reject the action)</li>
  <li><strong>ASK &lt;your question&gt;</strong> (ask for clarification)</li>
</ul>

<hr/>
<p>Autonomous Email Agent<br/>agent@famille-kloos.ai</p>
    `,
  };

  try {
    await transporter.sendMail(message);
    logger.info('Reminder email sent', { to, taskId });
  } catch (error) {
    logger.error('Failed to send reminder email', { to, taskId, error });
    throw error;
  }
}
