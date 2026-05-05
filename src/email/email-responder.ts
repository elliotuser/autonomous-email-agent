import * as nodemailer from 'nodemailer';
import { Config } from '../types';
import { logger } from '../logging';

let transporter: nodemailer.Transporter | null = null;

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
    secure: config.smtp.port === 465,
    requireTLS: true,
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

---

Aufgabe empfangen: "${subject}"

Ich habe Ihre E-Mail erhalten und habe begonnen, die Aufgabe zu bearbeiten.
Sie erhalten ein Update, wenn die Aufgabe abgeschlossen ist.

---
Autonomous Email Agent
agent@familie-kloos.ai
    `.trim(),
    html: `
<div style="font-family: Arial, sans-serif; line-height: 1.6;">
  <div style="border-bottom: 2px solid #2196F3; padding-bottom: 20px;">
    <h3 style="color: #2196F3;">Task Received</h3>
    <p>I have received your email and have started processing the task: "<strong>${escapeHtml(subject)}</strong>"</p>
    <p>You will receive an update when the task is complete.</p>
  </div>

  <div style="padding-top: 20px;">
    <h3 style="color: #2196F3;">Aufgabe Empfangen</h3>
    <p>Ich habe Ihre E-Mail erhalten und habe begonnen, die Aufgabe zu bearbeiten: "<strong>${escapeHtml(subject)}</strong>"</p>
    <p>Sie erhalten ein Update, wenn die Aufgabe abgeschlossen ist.</p>
  </div>

  <hr style="margin-top: 20px;"/>
  <p style="color: #666; font-size: 12px;">Autonomous Email Agent<br/>agent@familie-kloos.ai</p>
</div>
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

export async function sendCompletion(
  to: string,
  taskId: number,
  subject: string,
  result: string
): Promise<void> {
  if (!transporter) {
    throw new Error('Email responder not initialized');
  }

  const textContent = `
✅ TASK COMPLETED

Task #${taskId}: ${subject}

Result:
${result}

---

✅ AUFGABE ABGESCHLOSSEN

Aufgabe #${taskId}: ${subject}

Ergebnis:
${result}

---
Autonomous Email Agent
agent@familie-kloos.ai
  `.trim();

  const htmlContent = `
<div style="font-family: Arial, sans-serif; line-height: 1.6;">
  <div style="border-bottom: 2px solid #4CAF50; padding-bottom: 20px;">
    <h2 style="color: #4CAF50;">✅ TASK COMPLETED</h2>
    <p><strong>Task #${taskId}:</strong> ${escapeHtml(subject)}</p>
    <h3>Result:</h3>
    <pre style="background: #f5f5f5; padding: 10px; border-radius: 5px; overflow-x: auto;">${escapeHtml(result)}</pre>
  </div>

  <div style="padding-top: 20px;">
    <h2 style="color: #4CAF50;">✅ AUFGABE ABGESCHLOSSEN</h2>
    <p><strong>Aufgabe #${taskId}:</strong> ${escapeHtml(subject)}</p>
    <h3>Ergebnis:</h3>
    <pre style="background: #f5f5f5; padding: 10px; border-radius: 5px; overflow-x: auto;">${escapeHtml(result)}</pre>
  </div>

  <hr style="margin-top: 20px;"/>
  <p style="color: #666; font-size: 12px;">Autonomous Email Agent<br/>agent@familie-kloos.ai</p>
</div>
  `;

  const message = {
    from: process.env.AGENT_EMAIL || 'agent@familie-kloos.ai',
    to,
    subject: `[Task #${taskId}] ✅ COMPLETED / ABGESCHLOSSEN: ${subject}`,
    text: textContent,
    html: htmlContent,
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

  const textContent = `
❌ TASK FAILED

Task #${taskId}: ${subject}

Error Report:
${error}

---

❌ AUFGABE FEHLGESCHLAGEN

Aufgabe #${taskId}: ${subject}

Fehlerbericht:
${error}

---
Autonomous Email Agent
agent@familie-kloos.ai
  `.trim();

  const htmlContent = `
<div style="font-family: Arial, sans-serif; line-height: 1.6;">
  <div style="border-bottom: 2px solid #f44336; padding-bottom: 20px;">
    <h2 style="color: #f44336;">❌ TASK FAILED</h2>
    <p><strong>Task #${taskId}:</strong> ${escapeHtml(subject)}</p>
    <h3>Error Report:</h3>
    <pre style="background: #ffebee; padding: 10px; border-radius: 5px; overflow-x: auto; color: #c62828;">${escapeHtml(error)}</pre>
  </div>

  <div style="padding-top: 20px;">
    <h2 style="color: #f44336;">❌ AUFGABE FEHLGESCHLAGEN</h2>
    <p><strong>Aufgabe #${taskId}:</strong> ${escapeHtml(subject)}</p>
    <h3>Fehlerbericht:</h3>
    <pre style="background: #ffebee; padding: 10px; border-radius: 5px; overflow-x: auto; color: #c62828;">${escapeHtml(error)}</pre>
  </div>

  <hr style="margin-top: 20px;"/>
  <p style="color: #666; font-size: 12px;">Autonomous Email Agent<br/>agent@familie-kloos.ai</p>
</div>
  `;

  const message = {
    from: process.env.AGENT_EMAIL || 'agent@familie-kloos.ai',
    to,
    subject: `[Task #${taskId}] ❌ FAILED / FEHLGESCHLAGEN: ${subject}`,
    text: textContent,
    html: htmlContent,
  };

  try {
    await transporter.sendMail(message);
    logger.info('Error email sent', { to, taskId });
  } catch (error) {
    logger.error('Failed to send error email', { to, taskId, error });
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
    to: 'philipp@familie-kloos.com',
    subject: `[Task #${taskId}] Permission required: ${subject}`,
    text: `
AWAITING YOUR APPROVAL

Task #${taskId}: ${subject}
Requested by: ${to}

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
<p><strong>Requested by:</strong> ${escapeHtml(to)}</p>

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
<p>Autonomous Email Agent<br/>agent@familie-kloos.ai</p>
    `,
  };

  try {
    await transporter.sendMail(message);
    logger.info('Approval request email sent', { from: to, to: 'philipp@familie-kloos.com', taskId });
  } catch (error) {
    logger.error('Failed to send approval request email', { from: to, to: 'philipp@familie-kloos.com', taskId, error });
    throw error;
  }
}

export async function sendReminder(to: string, taskId: number, subject: string, hoursWaiting: number): Promise<void> {
  if (!transporter) {
    throw new Error('Email responder not initialized');
  }

  const message = {
    from: process.env.AGENT_EMAIL || 'agent@familie-kloos.ai',
    to: 'philipp@familie-kloos.com',
    subject: `[REMINDER] Approval needed for Task #${taskId}: ${subject}`,
    text: `
[REMINDER] Still awaiting your approval

Task #${taskId}: ${subject}
Requested by: ${to}

Your approval status: PENDING (waiting for ${hoursWaiting} hours)

Please reply to this email with one of:
- YES (approve the action)
- NO (reject the action)
- ASK <your question> (ask for clarification)

---
Autonomous Email Agent
agent@familie-kloos.ai
    `.trim(),
    html: `
<h2>[REMINDER] Still awaiting your approval</h2>
<p><strong>Task #${taskId}:</strong> ${escapeHtml(subject)}</p>
<p><strong>Requested by:</strong> ${escapeHtml(to)}</p>

<p><strong>Your approval status:</strong> PENDING (waiting for ${hoursWaiting} hours)</p>

<p>Please reply to this email with one of:</p>
<ul>
  <li><strong>YES</strong> (approve the action)</li>
  <li><strong>NO</strong> (reject the action)</li>
  <li><strong>ASK &lt;your question&gt;</strong> (ask for clarification)</li>
</ul>

<hr/>
<p>Autonomous Email Agent<br/>agent@familie-kloos.ai</p>
    `,
  };

  try {
    await transporter.sendMail(message);
    logger.info('Reminder email sent', { from: to, to: 'philipp@familie-kloos.com', taskId });
  } catch (error) {
    logger.error('Failed to send reminder email', { from: to, to: 'philipp@familie-kloos.com', taskId, error });
    throw error;
  }
}
