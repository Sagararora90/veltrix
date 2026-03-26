const { spawn } = require('child_process');
const logger = require('./logger');

/**
 * PinggyTunnel creates a public HTTPS gateway using a simple SSH tunnel.
 * No local binaries required (uses Windows native SSH).
 */
class PinggyTunnel {
  constructor() {
    this.process = null;
    this.publicUrl = null;
  }

  async start(port = 3000) {
    return new Promise((resolve) => {
      logger.info(`🌐 Opening Global Any-Connect Tunnel on port ${port}...`);

      // 30-second timeout to prevent hanging the whole app
      const timeout = setTimeout(() => {
        logger.warn("🌐 Tunnel initialization timed out. Proceeding without global link.");
        resolve(null);
      }, 30000);

      // Using the free Pinggy service via SSH
      this.process = spawn('ssh', [
        '-o', 'StrictHostKeyChecking=no',
        '-p', '443',
        '-R', `0:localhost:${port}`,
        'ran-veltrix@a.pinggy.io' // Using a custom name to help identification
      ]);

      this.process.stdout.on('data', (data) => {
        const str = data.toString();
        // Broader regex to catch v2/v3 Pinggy links
        const match = str.match(/https:\/\/[a-z0-9\-\.]+(pinggy\.link|pinggy\.io|pinggy\.com)/i);
        if (match) {
          clearTimeout(timeout);
          this.publicUrl = match[0];
          logger.success(`🔗 Global Access URL: ${this.publicUrl}`);
          resolve(this.publicUrl);
        }
      });

      this.process.stderr.on('data', (data) => {
        // Pinggy sends instructions over stderr
      });

      this.process.on('close', (code) => {
        logger.warn(`🌐 Tunnel closed with code ${code}`);
      });
    });
  }

  stop() {
    if (this.process) {
      this.process.kill();
      this.process = null;
    }
  }
}

module.exports = new PinggyTunnel();
