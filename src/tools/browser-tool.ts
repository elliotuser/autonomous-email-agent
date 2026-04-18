import { chromium, Browser, Page } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';
import { logger } from '../logging';
import { addLog } from '../database/db';

let browser: Browser | null = null;

function isUrlAllowed(url: string): boolean {
  try {
    const parsedUrl = new URL(url);
    const protocol = parsedUrl.protocol.toLowerCase();

    // Only allow http and https protocols
    if (!['http:', 'https:'].includes(protocol)) {
      return false;
    }

    // Block localhost/127.0.0.1 (potential SSRF)
    const hostname = parsedUrl.hostname?.toLowerCase() || '';
    if (['localhost', '127.0.0.1', '::1', '0.0.0.0', '[::1]'].includes(hostname)) {
      return false;
    }

    return true;
  } catch (error) {
    return false;
  }
}

async function initBrowser(): Promise<Browser> {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
  }
  return browser;
}

async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
  }
}

async function takeScreenshotWithPage(pageInstance: Page, taskId: number, name: string): Promise<string> {
  const screenshotDir = path.join('./logs', `task-${taskId}`, 'screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const filePath = path.join(screenshotDir, `${name}.png`);
  await pageInstance.screenshot({ path: filePath });

  logger.info('Screenshot saved', { taskId, name, path: filePath });
  return filePath;
}

export async function executeBrowserTool(action: string, params: any, taskId: number): Promise<any> {
  let browserInstance: Browser | null = null;
  let pageInstance: Page | null = null;

  try {
    browserInstance = await initBrowser();
    pageInstance = await browserInstance.newPage();

    let result: any = {};

    switch (action) {
      case 'navigate': {
        const url = params.url || params.href;
        if (!url) throw new Error('URL is required');

        if (!isUrlAllowed(url)) {
          throw new Error(`URL not allowed: ${url} (only http/https to non-localhost URLs allowed)`);
        }

        logger.info('Navigating to URL', { url, taskId });
        await pageInstance.goto(url, { waitUntil: 'networkidle' });

        const screenshotPath = await takeScreenshotWithPage(pageInstance, taskId, `navigate-${Date.now()}`);
        result = {
          success: true,
          message: `Navigated to ${url}`,
          screenshot: screenshotPath,
          url: pageInstance.url(),
        };
        break;
      }

      case 'click': {
        const selector = params.selector;
        if (!selector) throw new Error('Selector is required');

        logger.info('Clicking element', { selector, taskId });
        await pageInstance.click(selector);
        await pageInstance.waitForLoadState('networkidle');

        const screenshotPath = await takeScreenshotWithPage(pageInstance, taskId, `click-${Date.now()}`);
        result = {
          success: true,
          message: `Clicked ${selector}`,
          screenshot: screenshotPath,
        };
        break;
      }

      case 'fill_form': {
        const fields = params.fields || params.data;
        if (!fields) throw new Error('Form fields are required');

        logger.info('Filling form', { fieldCount: Object.keys(fields).length, taskId });

        for (const [selector, value] of Object.entries(fields)) {
          await pageInstance.fill(selector, String(value));
        }

        const screenshotPath = await takeScreenshotWithPage(pageInstance, taskId, `form-${Date.now()}`);
        result = {
          success: true,
          message: 'Form filled',
          screenshot: screenshotPath,
        };
        break;
      }

      case 'get_text': {
        const selector = params.selector;
        if (!selector) throw new Error('Selector is required');

        logger.info('Getting text', { selector, taskId });
        const text = await pageInstance.locator(selector).textContent();

        result = {
          success: true,
          text: text || '',
        };
        break;
      }

      case 'wait_for': {
        const selector = params.selector;
        const timeout = params.timeout || 5000;

        if (!selector) throw new Error('Selector is required');

        logger.info('Waiting for element', { selector, timeout, taskId });
        await pageInstance.waitForSelector(selector, { timeout });

        const screenshotPath = await takeScreenshotWithPage(pageInstance, taskId, `wait-${Date.now()}`);
        result = {
          success: true,
          message: `Element appeared: ${selector}`,
          screenshot: screenshotPath,
        };
        break;
      }

      default:
        throw new Error(`Unknown browser action: ${action}`);
    }

    addLog({
      task_id: taskId,
      message: `Browser tool: ${action} - ${result.message || 'success'}`,
      severity: 'INFO',
    });

    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Browser tool error', { action, taskId, error: errorMessage });

    addLog({
      task_id: taskId,
      message: `Browser tool error: ${action} - ${errorMessage}`,
      severity: 'ERROR',
    });

    throw error;
  } finally {
    // Always clean up page resources for this task
    if (pageInstance) {
      await pageInstance.close().catch((err) => {
        logger.error('Error closing page', { taskId, error: String(err) });
      });
    }
  }
}
