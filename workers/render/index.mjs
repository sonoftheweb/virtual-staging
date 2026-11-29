const heartbeatMs = Number(process.env.WORKER_HEARTBEAT_MS ?? 30000);

console.log(`[worker] render worker placeholder started (pid ${process.pid})`);
console.log('[worker] ticket #13 will replace this process with the Redis-backed render consumer');

const timer = setInterval(() => {
  console.log(`[worker] alive ${new Date().toISOString()}`);
}, heartbeatMs);

function shutdown(signal) {
  console.log(`[worker] received ${signal}; exiting`);
  clearInterval(timer);
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
