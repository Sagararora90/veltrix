require('dotenv').config();
const path = require('path');
const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const { exec } = require('child_process');
const logger = require('./utils/logger');
const FfmpegStreamer = require('./utils/FfmpegStreamer');
const NativeRemoteWorker = require('./utils/NativeRemoteWorker');
const PinggyTunnel = require('./utils/PinggyTunnel');
const SignalRelay = require('./utils/SignalRelay');
const ScoutService = require('./utils/ScoutService');

// ── Veltrix Secure Remote Server ──
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: "*" } });

app.use(express.static(path.join(__dirname, '..', 'public')));

// The Master VPN Password
const MASTER_PASSWORD = process.env.VELTRIX_PASSWORD || 'admin123';

async function setupRemoteDesktop() {
  NativeRemoteWorker.start();
  ScoutService.start();


  FfmpegStreamer.on('frame', (data) => {
    io.volatile.emit('remote:frame', data);
  });

  io.on('connection', (socket) => {
    logger.info(`🔒 New connection attempt [${socket.id}]`);
    let authenticated = false;

    socket.on('auth', ({ password }) => {
      if (password === MASTER_PASSWORD) {
        authenticated = true;
        socket.emit('auth_success');
        logger.success(`🔓 Access Granted to [${socket.id}]`);
      } else {
        socket.emit('auth_fail', 'Invalid Master Password');
        logger.warn(`🚫 Access Denied to [${socket.id}]`);
      }
    });

    socket.use((packet, next) => {
      if (packet[0] === 'auth') return next();
      if (!authenticated) return next(new Error('Unauthorized Call'));
      next();
    });

    socket.on('remote:start', (opts) => {
      const quality = opts?.quality || 'hd';
      if (!FfmpegStreamer.ffmpegProcess) {
        FfmpegStreamer.setQuality(quality);
        FfmpegStreamer.start();
      }
    });

    socket.on('remote:quality', (opts) => {
      FfmpegStreamer.setQuality(opts?.quality || 'hd');
    });

    socket.on('remote:click', ({ rx, ry, button }) => {
      NativeRemoteWorker.click(rx, ry, button);
    });

    socket.on('remote:move', ({ rx, ry }) => {
      NativeRemoteWorker.move(rx, ry);
    });

    socket.on('remote:scroll', ({ delta }) => {
      NativeRemoteWorker.scroll(delta);
    });

    socket.on('remote:key', ({ key }) => {
      const cmd = `powershell -command "(New-Object -ComObject WScript.Shell).SendKeys('${key.replace(/'/g, "''")}')"`;
      exec(cmd);
    });

    socket.on('remote:type', ({ text }) => {
      const safeText = text.replace(/'/g, "''").replace(/[+^%~(){}[\]]/g, '{$&}');
      const cmd = `powershell -command "(New-Object -ComObject WScript.Shell).SendKeys('${safeText}')"`;
      exec(cmd);
    });

    socket.on('disconnect', () => {
      if (io.engine.clientsCount === 0) {
         FfmpegStreamer.stop();
      }
    });
  });

  // Start Global Services
  httpServer.listen(3000, '0.0.0.0', async () => {
    logger.banner();
    logger.info(`✅ Veltrix Remote Manager live at http://0.0.0.0:3000`);
    
    // Start Signal Relay immediately so the heartbeat is sent ASAP
    SignalRelay.start();

    // Start Tunnel (Async, doesn't block the app)
    PinggyTunnel.start(3000).then((publicUrl) => {
      if (publicUrl) {
        SignalRelay.start(publicUrl); // Update with tunnel URL
        SignalRelay.postMessage(`🌐 Global Gateway Active: ${publicUrl}`);
      }
    }).catch(err => {
      logger.error('Global Tunnel Error: ' + err.message);
    });
  });
}

setupRemoteDesktop();
