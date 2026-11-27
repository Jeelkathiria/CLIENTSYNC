const colors = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  teal: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

function formatMessage(level, message) {
  const timestamp = new Date().toISOString();
  return `${colors.dim}[${timestamp}]${colors.reset} [${level}] ${message}`;
}

export const logger = {
  info: (msg, ...args) => console.log(formatMessage(`${colors.teal}INFO${colors.reset}`, msg), ...args),
  success: (msg, ...args) => console.log(formatMessage(`${colors.green}SUCCESS${colors.reset}`, msg), ...args),
  warn: (msg, ...args) => console.warn(formatMessage(`${colors.yellow}WARN${colors.reset}`, msg), ...args),
  error: (msg, ...args) => console.error(formatMessage(`${colors.red}ERROR${colors.reset}`, msg), ...args),
  debug: (msg, ...args) => {
    if (process.env.NODE_ENV !== 'production') {
      console.log(formatMessage(`${colors.dim}DEBUG${colors.reset}`, msg), ...args);
    }
  },
};
