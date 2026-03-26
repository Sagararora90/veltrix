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

      // Using the free Pinggy service via SSH
      this.process = spawn('ssh', [
        '-o', 'StrictHostKeyChecking=no',
        '-p', '443',
        '-R', `0:localhost:${port}`,
        'ran-veltrix@a.pinggy.io' // Using a custom name to help identification
      ]);

      this.process.stdout.on('data', (data) => {
        const str = data.toString();
        // Look for the https link in the output
        const match = str.match(/https:\/\/[a-z0-9\-]+\.a\.free\.pinggy\.link/);
        if (match) {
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
