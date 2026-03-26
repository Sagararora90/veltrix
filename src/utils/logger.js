const fs = require('fs');
const path = require('path');
const EventEmitter = require('events');

const logEmitter = new EventEmitter();

const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',
};

const ICONS = {
  info: 'ℹ️ ',
  success: '✅',
  warn: '⚠️ ',
  error: '❌',
  agent: '🤖',
  whatsapp: '📱',
  brain: '🧠',
  action: '⚡',
  security: '🔐',
  memory: '💾',
};

// Ensure logs directory exists in the actual filesystem (not the pkg snapshot)
const logDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logDir)) {
  try {
    fs.mkdirSync(logDir, { recursive: true });
  } catch (e) {
    // Fallback if cwd is restricted
  }
}
const logFile = path.join(logDir, 'agent.log');


function getTimestamp() {
  return new Date().toLocaleTimeString('en-US', { hour12: false });
}

function writeToFile(level, message) {
  const line = `[${new Date().toISOString()}] [${level.toUpperCase()}] ${message}\n`;
  fs.appendFileSync(logFile, line);
}

function log(color, icon, level, message) {
  const timestamp = getTimestamp();
  console.log(`${COLORS.gray}[${timestamp}]${COLORS.reset} ${icon} ${color}${message}${COLORS.reset}`);
  writeToFile(level, message);
  
  // Broadcast to ui
  logEmitter.emit('log', { timestamp, level, icon, message });
}

const logger = {
  info:     (msg) => log('', ICONS.info, 'info', msg),
  success:  (msg) => log(COLORS.green, ICONS.success, 'success', msg),
  warn:     (msg) => log(COLORS.yellow, ICONS.warn, 'warn', msg),
  error:    (msg) => log(COLORS.red, ICONS.error, 'error', msg),
  agent:    (msg) => log(COLORS.cyan, ICONS.agent, 'agent', msg),
  whatsapp: (msg) => log(COLORS.green, ICONS.whatsapp, 'whatsapp', msg),
  brain:    (msg) => log(COLORS.magenta, ICONS.brain, 'brain', msg),
  action:   (msg) => log(COLORS.blue, ICONS.action, 'action', msg),
  security: (msg) => log(COLORS.yellow, ICONS.security, 'security', msg),
  memory:   (msg) => log(COLORS.blue, ICONS.memory, 'memory', msg),

  banner(name) {
    const art = `${COLORS.cyan}${COLORS.bright}
██████╗ ███████╗██╗     ████████╗██████╗ ██╗██╗  ██╗
██╔══██╗██╔════╝██║     ╚══██╔══╝██╔══██╗██║╚██╗██╔╝
██████╔╝█████╗  ██║        ██║   ██████╔╝██║ ╚███╔╝ 
██╔══██╗██╔══╝  ██║        ██║   ██╔══██╗██║ ██╔██╗ 
██████╔╝███████╗███████╗   ██║   ██║  ██║██║██╔╝ ██╗
╚═════╝ ╚══════╝╚══════╝   ╚═╝   ╚═╝  ╚═╝╚═╝╚═╝  ╚═╝
${COLORS.reset}${COLORS.gray}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${COLORS.reset}
  ${COLORS.white}${COLORS.bright}VELTRIX AI SYSTEM INITIALIZING...${COLORS.reset}
  ${COLORS.gray}Neural Intelligence Core: ONLINE
  System Control Module: READY
  Memory Engine: LOADED
  WhatsApp Interface: CONNECTED${COLORS.reset}
${COLORS.gray}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${COLORS.reset}
`;
    console.log(art);
  },
  logEmitter,
};

module.exports = logger;
