import { getPendingApprovals, respondToApproval, recordReminderSent, getTask, updateTaskStatus, addLog } from '../database/db';
import { parseReplyResponse } from './email-parser';
import { sendReminder } from './email-responder';
import { runAgentLoop } from '../agent/agentic-loop';
import { logger } from '../logging';

export async function processPendingApprovals(): Promise<void> {
  const approvals = getPendingApprovals();

  logger.info('Processing pending approvals', { count: approvals.length });

  for (const approval of approvals) {
    const task = getTask(approval.task_id);
    if (!task) continue;

    // Check if 24+ hours have passed since approval was requested
    const now = new Date();
    const requestedAt = new Date(approval.approval_requested_at!);
    const hoursSince = (now.getTime() - requestedAt.getTime()) / (1000 * 60 * 60);

    if (hoursSince >= 24) {
      // Send reminder
      try {
        await sendReminder(task.email_from, approval.task_id, task.subject, Math.floor(hoursSince));
        recordReminderSent(approval.id!);

        logger.info('Sent approval reminder', { taskId: approval.task_id, hoursSince });

        addLog({
          task_id: approval.task_id,
          message: `Approval reminder sent (waiting ${Math.floor(hoursSince)}h)`,
          severity: 'INFO',
        });
      } catch (error) {
        logger.error('Failed to send approval reminder', { taskId: approval.task_id, error });
      }
    }
  }
}

export async function handleApprovalResponse(taskId: number, responseText: string): Promise<void> {
  const response = parseReplyResponse(responseText);

  if (!response) {
    logger.warn('Could not parse approval response', { taskId, responseText });
    return;
  }

  logger.info('Processing approval response', { taskId, response });

  // Update approval record
  const approvals = getPendingApprovals();
  const approval = approvals.find(a => a.task_id === taskId);

  if (!approval) {
    logger.warn('No pending approval found for task', { taskId });
    return;
  }

  respondToApproval(approval.id!, response);

  addLog({
    task_id: taskId,
    message: `User response to approval: ${response}`,
    severity: 'INFO',
  });

  if (response === 'YES') {
    logger.info('Approval granted, resuming task', { taskId });

    updateTaskStatus(taskId, 'approved');

    // Resume agent loop
    try {
      await runAgentLoop(taskId);
    } catch (error) {
      logger.error('Error resuming task', { taskId, error });
    }
  } else if (response === 'NO') {
    logger.info('Approval denied', { taskId });
    updateTaskStatus(taskId, 'approval_denied');

    addLog({
      task_id: taskId,
      message: 'User denied the action',
      severity: 'WARN',
    });
  } else if (response === 'ASK') {
    logger.info('User requesting clarification', { taskId });

    addLog({
      task_id: taskId,
      message: 'User is asking for clarification - human review needed',
      severity: 'WARN',
    });
  }
}
