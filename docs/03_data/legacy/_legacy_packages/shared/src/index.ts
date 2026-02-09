export const constants = {
  repoName: 'atlon',
};

type Logger = {
  info: (message: string) => void;
  warn: (message: string) => void;
  error: (message: string) => void;
};

export const createLogger = (namespace: string): Logger => ({
  info: (message) => console.log(`[${namespace}] ${message}`),
  warn: (message) => console.warn(`[${namespace}] ${message}`),
  error: (message) => console.error(`[${namespace}] ${message}`),
});
