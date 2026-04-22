#!/usr/bin/env node

/**
 * Autonomous Email-Driven Agent - Interactive Setup Wizard
 * Professional Windows-installer-style configuration
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
};

const PROJECT_ROOT = path.join(__dirname, '..');
const ENV_FILE = path.join(PROJECT_ROOT, '.env');

let config = {
  IMAP_HOST: '',
  IMAP_PORT: '993',
  IMAP_TLS: 'true',
  IMAP_USER: '',
  IMAP_PASSWORD: '',
  SMTP_HOST: '',
  SMTP_PORT: '587',
  SMTP_SECURE: 'true',
  SMTP_USER: '',
  SMTP_PASSWORD: '',
  AGENT_EMAIL: '',
  ANTHROPIC_API_KEY: '',
  WHITELISTED_SENDERS: '',
  MAX_READ_SIZE: '10485760',
  MAX_WRITE_SIZE: '5242880',
  CLI_TIMEOUT: '30000',
  MAX_ITERATIONS: '10',
  MAX_PATTERN_LENGTH: '500',
  DATABASE_PATH: './data/agent.db',
  LOGS_DIR: './logs',
  LOG_LEVEL: 'info',
};

const currentStep = { value: 0 };
const totalSteps = 6;

function clear() {
  console.clear();
}

function header() {
  clear();
  console.log(`${colors.cyan}${colors.bright}╔════════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.cyan}${colors.bright}║                                                                    ║${colors.reset}`);
  console.log(`${colors.cyan}${colors.bright}║       Autonomous Email-Driven Agent - Setup Wizard v1.0.0        ║${colors.reset}`);
  console.log(`${colors.cyan}${colors.bright}║                                                                    ║${colors.reset}`);
  console.log(`${colors.cyan}${colors.bright}╚════════════════════════════════════════════════════════════════╝${colors.reset}`);
  console.log('');
}

function stepHeader(step, title) {
  currentStep.value = step;
  header();
  console.log(`${colors.blue}${colors.bright}[${step}/${totalSteps}] ${title}${colors.reset}`);
  console.log(`${colors.dim}${'─'.repeat(65)}${colors.reset}`);
  console.log('');
}

function question(prompt, defaultValue = null, isPassword = false) {
  return new Promise((resolve) => {
    const displayPrompt = defaultValue ? `${prompt} [${defaultValue}]: ` : `${prompt}: `;

    if (isPassword) {
      process.stdout.write(displayPrompt);
      const stdin = process.stdin;
      stdin.resume();
      stdin.setRawMode(true);
      let password = '';
      stdin.on('data', (char) => {
        if (char === '\n' || char === '\r' || char.charCodeAt(0) === 13) {
          stdin.setRawMode(false);
          stdin.pause();
          console.log('');
          resolve(password || defaultValue || '');
        } else if (char === '\u0003') {
          process.exit();
        } else {
          password += char;
          process.stdout.write('•');
        }
      });
    } else {
      rl.question(`${colors.green}${displayPrompt}${colors.reset}`, (answer) => {
        resolve(answer || defaultValue || '');
      });
    }
  });
}

function showInfo(text) {
  console.log(`${colors.dim}ℹ ${text}${colors.reset}`);
}

function showError(text) {
  console.log(`${colors.red}✗ ${text}${colors.reset}`);
}

function showSuccess(text) {
  console.log(`${colors.green}✓ ${text}${colors.reset}`);
}

async function step1_Welcome() {
  stepHeader(1, 'Welcome');

  console.log('This wizard will configure your Email-Driven Agent with:');
  console.log('');
  console.log(`  ${colors.green}✓${colors.reset} Email credentials (IMAP/SMTP)`);
  console.log(`  ${colors.green}✓${colors.reset} Claude API key`);
  console.log(`  ${colors.green}✓${colors.reset} Security settings (sender whitelist)`);
  console.log(`  ${colors.green}✓${colors.reset} Resource limits (optional)`);
  console.log('');
  console.log(`${colors.yellow}Note:${colors.reset} For Gmail, you'll need an App Password (not your regular password)`);
  console.log('       See: https://myaccount.google.com/apppasswords');
  console.log('');

  await question('Press Enter to continue');
}

async function step2_Email() {
  stepHeader(2, 'Email Configuration (IMAP - Receiving)');

  console.log(`${colors.bright}Email Server Details${colors.reset}`);
  config.IMAP_HOST = await question('  IMAP Host', config.IMAP_HOST);
  config.IMAP_PORT = await question('  IMAP Port', config.IMAP_PORT);
  config.IMAP_TLS = (await question('  Use TLS? (y/n)', 'y')) === 'y' ? 'true' : 'false';

  console.log('');
  console.log(`${colors.bright}Your Email Address${colors.reset}`);
  config.IMAP_USER = await question('  Email address');
  while (!config.IMAP_USER || !config.IMAP_USER.includes('@')) {
    showError('Please enter a valid email address');
    config.IMAP_USER = await question('  Email address');
  }

  console.log('');
  console.log(`${colors.bright}Authentication${colors.reset}`);
  config.IMAP_PASSWORD = await question('  Password', '', true);

  showSuccess(`Configured: ${config.IMAP_HOST}:${config.IMAP_PORT}`);
}

async function step3_SMTP() {
  stepHeader(3, 'Email Configuration (SMTP - Sending)');

  console.log(`${colors.bright}Email Server Details${colors.reset}`);
  config.SMTP_HOST = await question('  SMTP Host', config.SMTP_HOST);
  config.SMTP_PORT = await question('  SMTP Port', config.SMTP_PORT);
  config.SMTP_SECURE = (await question('  Use TLS/SSL? (y/n)', 'y')) === 'y' ? 'true' : 'false';

  console.log('');
  console.log(`${colors.bright}Authentication${colors.reset}`);
  const sameUser = await question('  Same email as IMAP? (y/n)', 'y');
  if (sameUser === 'y') {
    config.SMTP_USER = config.IMAP_USER;
  } else {
    config.SMTP_USER = await question('  Email address');
  }

  const samePass = await question('  Same password as IMAP? (y/n)', 'y');
  if (samePass === 'y') {
    config.SMTP_PASSWORD = config.IMAP_PASSWORD;
  } else {
    config.SMTP_PASSWORD = await question('  Password', '', true);
  }

  console.log('');
  console.log(`${colors.bright}Agent Email Address${colors.reset}`);
  showInfo('This is shown in email responses (can be same as your email)');
  config.AGENT_EMAIL = await question('  Agent email');

  showSuccess(`Configured: ${config.SMTP_HOST}:${config.SMTP_PORT}`);
}

async function step4_API() {
  stepHeader(4, 'Claude API Configuration');

  console.log(`${colors.bright}Anthropic API Key${colors.reset}`);
  showInfo('Get your key from: https://console.anthropic.com/api-keys');
  console.log('');

  config.ANTHROPIC_API_KEY = await question('  API Key', '', true);
  while (!config.ANTHROPIC_API_KEY) {
    showError('API key is required');
    config.ANTHROPIC_API_KEY = await question('  API Key', '', true);
  }

  console.log('');
  console.log(`${colors.bright}Security - Whitelisted Senders${colors.reset}`);
  showInfo('Only these email addresses can send tasks to your agent');
  showInfo('Format: user1@example.com,user2@example.com,user3@gmail.com');
  console.log('');

  config.WHITELISTED_SENDERS = await question('  Whitelisted emails');
  while (!config.WHITELISTED_SENDERS) {
    showError('At least one email address is required');
    config.WHITELISTED_SENDERS = await question('  Whitelisted emails');
  }

  showSuccess('API configured');
}

async function step5_Limits() {
  stepHeader(5, 'Resource Limits (Optional)');

  console.log(`${colors.dim}Press Enter to keep default values${colors.reset}`);
  console.log('');

  console.log(`${colors.bright}File Size Limits${colors.reset}`);
  const readMB = await question('  Max file read size (MB)', '10');
  config.MAX_READ_SIZE = String(parseInt(readMB) * 1024 * 1024);

  const writeMB = await question('  Max file write size (MB)', '5');
  config.MAX_WRITE_SIZE = String(parseInt(writeMB) * 1024 * 1024);

  console.log('');
  console.log(`${colors.bright}Execution Limits${colors.reset}`);
  const timeoutSec = await question('  CLI command timeout (seconds)', '30');
  config.CLI_TIMEOUT = String(parseInt(timeoutSec) * 1000);

  const iterations = await question('  Max agent iterations', '10');
  config.MAX_ITERATIONS = iterations;

  const patternLen = await question('  Max code search pattern length', '500');
  config.MAX_PATTERN_LENGTH = patternLen;

  console.log('');
  console.log(`${colors.bright}Database & Logging${colors.reset}`);
  config.DATABASE_PATH = await question('  Database path', config.DATABASE_PATH);
  config.LOGS_DIR = await question('  Logs directory', config.LOGS_DIR);
  config.LOG_LEVEL = await question('  Log level (info/warn/error)', config.LOG_LEVEL);

  showSuccess('Limits configured');
}

async function step6_Review() {
  stepHeader(6, 'Review Configuration');

  console.log(`${colors.bright}Email Configuration${colors.reset}`);
  console.log(`  IMAP: ${config.IMAP_USER} @ ${config.IMAP_HOST}:${config.IMAP_PORT}`);
  console.log(`  SMTP: ${config.SMTP_USER} @ ${config.SMTP_HOST}:${config.SMTP_PORT}`);
  console.log(`  Agent: ${config.AGENT_EMAIL}`);

  console.log('');
  console.log(`${colors.bright}Security${colors.reset}`);
  console.log(`  Senders: ${config.WHITELISTED_SENDERS.split(',').length} address(es)`);
  console.log(`  API Key: ${config.ANTHROPIC_API_KEY.substring(0, 10)}...`);

  console.log('');
  console.log(`${colors.bright}Resource Limits${colors.reset}`);
  console.log(`  Read: ${parseInt(config.MAX_READ_SIZE) / 1024 / 1024}MB | Write: ${parseInt(config.MAX_WRITE_SIZE) / 1024 / 1024}MB`);
  console.log(`  Timeout: ${parseInt(config.CLI_TIMEOUT) / 1000}s | Iterations: ${config.MAX_ITERATIONS}`);

  console.log('');
  const confirmed = await question('Save configuration?', 'y');

  if (confirmed !== 'y' && confirmed !== 'yes') {
    showError('Setup cancelled');
    process.exit(1);
  }

  return true;
}

async function saveConfig() {
  clear();
  header();
  console.log(`${colors.blue}${colors.bright}Saving Configuration${colors.reset}`);
  console.log(`${colors.dim}${'─'.repeat(65)}${colors.reset}`);
  console.log('');

  try {
    const envContent = Object.entries(config)
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    fs.writeFileSync(ENV_FILE, `# Configuration generated by interactive setup\n# Generated: ${new Date().toISOString()}\n\n${envContent}\n`);
    fs.chmodSync(ENV_FILE, 0o600);

    showSuccess(`Configuration saved to ${ENV_FILE}`);
    console.log(`${colors.dim}File permissions: 600 (secure)${colors.reset}`);
  } catch (error) {
    showError(`Failed to save: ${error.message}`);
    process.exit(1);
  }

  console.log('');
  console.log(`${colors.bright}Next Steps:${colors.reset}`);
  console.log('  1. npm install       # Install dependencies');
  console.log('  2. npm run build     # Compile TypeScript');
  console.log('  3. npm start         # Start the agent');
  console.log('');

  console.log(`${colors.cyan}${colors.bright}╔════════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.cyan}${colors.bright}║                    Setup Complete! ✓                              ║${colors.reset}`);
  console.log(`${colors.cyan}${colors.bright}╚════════════════════════════════════════════════════════════════╝${colors.reset}`);
  console.log('');
}

async function main() {
  try {
    // Check if already configured
    if (fs.existsSync(ENV_FILE)) {
      header();
      console.log(`${colors.yellow}⚠ Configuration already exists at ${ENV_FILE}${colors.reset}`);
      console.log('');
      const reconfigure = await question('Reconfigure?', 'n');
      if (reconfigure !== 'y' && reconfigure !== 'yes') {
        console.log('Keeping existing configuration');
        rl.close();
        return;
      }
    }

    await step1_Welcome();
    await step2_Email();
    await step3_SMTP();
    await step4_API();
    await step5_Limits();
    await step6_Review();
    await saveConfig();

    rl.close();
  } catch (error) {
    console.error(`${colors.red}Error: ${error.message}${colors.reset}`);
    rl.close();
    process.exit(1);
  }
}

main();
