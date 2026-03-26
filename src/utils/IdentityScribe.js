const os = require('os');

/**
 * IdentityScribe gathers the physical DNA of the host machine
 * to identify it in the Veltrix Command Center.
 */
class IdentityScribe {
  static getIdentity() {
    const interfaces = os.networkInterfaces();
    let mac = 'unknown';
    let ip = '127.0.0.1';

    // Find the first non-internal IPv4 address and its MAC
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name]) {
        if (!iface.internal && iface.family === 'IPv4') {
          ip = iface.address;
          mac = iface.mac;
          break;
        }
      }
      if (mac !== 'unknown') break;
    }

    return {
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      ip: ip,
      mac: mac,
      timestamp: Date.now()
    };
  }
}

module.exports = IdentityScribe;
