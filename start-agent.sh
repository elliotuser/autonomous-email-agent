#!/bin/bash
# Autonomous Email Agent Startup Wrapper
# Runs the agent in the foreground with proper environment

export PATH="/home/philipp/.nvm/versions/node/v24.14.0/bin:$PATH"
export HOME="/home/philipp"
export NODE_ENV="production"

cd /home/philipp/.claude/skills/autonomous-email-agent

# Ensure logs directory exists
mkdir -p logs

# Run node directly instead of npm to avoid npm child process issues
exec /home/philipp/.nvm/versions/node/v24.14.0/bin/node --use-openssl-ca dist/index.js
