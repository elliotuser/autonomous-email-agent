import Anthropic from '@anthropic-ai/sdk';
import { logger } from '../logging';
import { getTask, updateTaskStatus, completeTask, failTask, createApproval, addLog } from '../database/db';
import { loadVaultContext, buildSystemPrompt } from './vault-loader';
import { assessPermissionLevel, formatApprovalQuestion, shouldBlock } from './permission-gate';
import { extractTaskDescription } from '../email/email-parser';
import { sendApprovalRequest, sendCompletion, sendError } from '../email/email-responder';
import { executeBrowserTool } from '../tools/browser-tool';
import { executeFileTool } from '../tools/file-tool';
import { executeCliTool } from '../tools/cli-tool';
import { executeCodeTool } from '../tools/code-tool';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function runAgentLoop(taskId: number): Promise<void> {
  try {
    const task = getTask(taskId);
    if (!task) {
      logger.error('Task not found', { taskId });
      return;
    }

    logger.info('Starting agent loop', { taskId, subject: task.subject });
    updateTaskStatus(taskId, 'in_progress');

    // Load vault context
    const taskDescription = `${task.subject}\n\n${task.body}`;
    const vaultContext = await loadVaultContext(taskDescription);

    // Build system prompt
    const systemPrompt = buildSystemPrompt(vaultContext);

    // Initialize conversation
    let conversationHistory: Anthropic.Messages.MessageParam[] = [
      {
        role: 'user',
        content: `Please help me with this task:\n\n${task.subject}\n\n${task.body}`,
      },
    ];

    // Run agent loop (max 10 iterations to prevent infinite loops)
    let iteration = 0;
    const maxIterations = 10;
    let taskComplete = false;

    while (iteration < maxIterations && !taskComplete) {
      iteration++;
      logger.info('Agent iteration', { taskId, iteration });

      // Call Claude API with tool use
      const response = await client.messages.create({
        model: 'claude-opus-4-7',
        max_tokens: 4096,
        system: systemPrompt,
        tools: [
          {
            name: 'browser',
            description: 'Control a web browser - navigate, click, fill forms, get text, take screenshots',
            input_schema: {
              type: 'object' as const,
              properties: {
                action: {
                  type: 'string',
                  enum: ['navigate', 'click', 'fill_form', 'get_text', 'wait_for'],
                  description: 'Browser action to perform',
                },
                params: {
                  type: 'object',
                  description: 'Parameters for the action',
                },
              },
              required: ['action', 'params'],
            },
          },
          {
            name: 'files',
            description: 'Read, write, or list files (respecting path constraints)',
            input_schema: {
              type: 'object' as const,
              properties: {
                action: {
                  type: 'string',
                  enum: ['read', 'write', 'list_dir'],
                  description: 'File operation to perform',
                },
                params: {
                  type: 'object',
                  description: 'Parameters for the action',
                },
              },
              required: ['action', 'params'],
            },
          },
          {
            name: 'cli',
            description: 'Execute bash commands (git, npm, bash scripts)',
            input_schema: {
              type: 'object' as const,
              properties: {
                action: {
                  type: 'string',
                  enum: ['bash', 'git', 'npm'],
                  description: 'CLI tool to use',
                },
                params: {
                  type: 'object',
                  description: 'Parameters for the command',
                },
              },
              required: ['action', 'params'],
            },
          },
          {
            name: 'code',
            description: 'Generate, modify, or search code',
            input_schema: {
              type: 'object' as const,
              properties: {
                action: {
                  type: 'string',
                  enum: ['generate', 'modify', 'search'],
                  description: 'Code operation to perform',
                },
                params: {
                  type: 'object',
                  description: 'Parameters for the operation',
                },
              },
              required: ['action', 'params'],
            },
          },
        ],
        messages: conversationHistory,
      });

      // Add assistant message to history with full content as returned by Claude
      conversationHistory.push({
        role: 'assistant',
        content: response.content as Anthropic.Messages.ContentBlockParam[],
      });

      // Process response for text detection and tool execution
      const toolUseBlocks = response.content.filter((block) => block.type === 'tool_use');

      for (const block of response.content) {
        if (block.type === 'text') {
          // Check if agent is requesting approval or reporting completion
          if (block.text.toLowerCase().includes('i need your approval')) {
            // Request approval
            const approvalQuestion = block.text;
            createApproval({
              task_id: taskId,
              question: approvalQuestion,
              context: `Iteration ${iteration}: ${block.text.substring(0, 500)}`,
            });

            await sendApprovalRequest(
              task.email_from,
              taskId,
              task.subject,
              approvalQuestion,
              vaultContext.substring(0, 1000)
            );

            logger.info('Approval requested', { taskId });
            updateTaskStatus(taskId, 'awaiting_approval');
            taskComplete = true;
          } else if (
            block.text.toUpperCase().includes('✅ TASK COMPLETE:') ||
            block.text.toLowerCase().includes('task complete') ||
            block.text.toLowerCase().includes('✅ done')
          ) {
            // Complete task
            completeTask(taskId, block.text);
            await sendCompletion(task.email_from, taskId, task.subject, block.text);
            logger.info('Task completed successfully', { taskId });
            taskComplete = true;
          } else {
            addLog({ task_id: taskId, message: block.text, severity: 'INFO' });
          }
        }
      }

      // Execute tools and add results
      for (const block of toolUseBlocks) {
        if (block.type === 'tool_use') {
          try {
            const toolResult = await executeTool(block.name, block.input as any, taskId);

            conversationHistory.push({
              role: 'user',
              content: [
                {
                  type: 'tool_result',
                  tool_use_id: block.id,
                  content: JSON.stringify(toolResult),
                },
              ] as any,
            });

            addLog({
              task_id: taskId,
              message: `Tool executed: ${block.name}`,
              severity: 'INFO',
            });
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);

            conversationHistory.push({
              role: 'user',
              content: [
                {
                  type: 'tool_result',
                  tool_use_id: block.id,
                  content: JSON.stringify({ error: errorMessage }),
                  is_error: true,
                },
              ] as any,
            });

            addLog({
              task_id: taskId,
              message: `Tool error: ${block.name} - ${errorMessage}`,
              severity: 'ERROR',
            });
          }
        }
      }

      // Check if we should stop
      if (response.stop_reason === 'end_turn' && !taskComplete) {
        // Agent is done but hasn't explicitly completed - ask for status
        conversationHistory.push({
          role: 'user',
          content: 'What is the current status? Are you done with this task?',
        });
      }
    }

    if (!taskComplete) {
      if (iteration >= maxIterations) {
        // Max iterations exceeded - send completion with what was done
        const lastLog = conversationHistory[conversationHistory.length - 1];
        const summary =
          lastLog && lastLog.role === 'assistant' && typeof lastLog.content === 'string'
            ? lastLog.content
            : `Task processing completed after ${iteration} iterations. Please review the logs for details.`;
        completeTask(taskId, summary);
        await sendCompletion(task.email_from, taskId, task.subject, summary);
        logger.info('Task completed (max iterations)', { taskId, iteration });
      } else {
        // Natural end without explicit completion - send what was accomplished
        const lastLog = conversationHistory[conversationHistory.length - 1];
        const summary =
          lastLog && lastLog.role === 'assistant' && typeof lastLog.content === 'string'
            ? lastLog.content
            : 'Task processing completed. Please review the logs for details.';
        completeTask(taskId, summary);
        await sendCompletion(task.email_from, taskId, task.subject, summary);
        logger.info('Task completed (natural end)', { taskId });
      }
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Agent loop error', { taskId, error: errorMessage });

    const task = getTask(taskId);
    if (task) {
      failTask(taskId, errorMessage);
      await sendError(task.email_from, taskId, task.subject, errorMessage);
    }
  }
}

async function executeTool(
  toolName: string,
  params: any,
  taskId: number
): Promise<Record<string, unknown>> {
  switch (toolName) {
    case 'browser':
      return executeBrowserTool(params.action, params.params, taskId);
    case 'files':
      return executeFileTool(params.action, params.params, taskId);
    case 'cli':
      return executeCliTool(params.action, params.params, taskId);
    case 'code':
      return executeCodeTool(params.action, params.params, taskId);
    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
}
