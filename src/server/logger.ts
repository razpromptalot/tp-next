export function logInfo(event: string, payload: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ level: 'info', event, ...payload, timestamp: new Date().toISOString() }));
}

export function logError(event: string, payload: Record<string, unknown> = {}) {
  console.error(JSON.stringify({ level: 'error', event, ...payload, timestamp: new Date().toISOString() }));
}
