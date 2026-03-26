const { spawn } = require('child_process');
const EventEmitter = require('events');
const logger = require('./logger');
const path = require('path');
const fs = require('fs');

class FfmpegStreamer extends EventEmitter {
  constructor() {
    super();
    this.ffmpegProcess = null;
    this.buffer = Buffer.alloc(0);
    this.SOI = Buffer.from([0xff, 0xd8]); // Start of Image (JPEG)
    this.EOI = Buffer.from([0xff, 0xd9]); // End of Image (JPEG)
    
    // Lower = better quality/larger size. Adjusted to 12 for high performance mobile streaming.
    this.quality = 10; 
    this.scale = '1024:-1'; // Default internal resolution
    this.framerate = 30;
  }

  start() {
    // If running as a compiled .exe via pkg, use process.execPath to find the physical folder.
    // Otherwise, use standard __dirname for local development.
    const isPkg = typeof process.pkg !== 'undefined';
    const baseDir = isPkg ? path.dirname(process.execPath) : path.join(__dirname, '..', '..');
    const ffmpegPath = path.join(baseDir, 'bin', 'ffmpeg');
    
    if (!fs.existsSync(ffmpegPath + '.exe')) {
      logger.error('FFMPEG binary not found! Please ensure it is downloaded to bin/ffmpeg.exe.');
      return;
    }


    logger.info(`🚀 Pro-Stream: Starting FFMPEG Hardware Capture at 30 FPS (Q=${this.quality}, Res=${this.scale})...`);

    const args = [
      '-f', 'gdigrab',          
      '-framerate', '30', 
      '-draw_mouse', '1',       
      '-i', 'desktop',          
      '-vf', `scale=${this.scale}:flags=fast_bilinear`, 
      '-c:v', 'mjpeg',          
      '-q:v', this.quality.toString(), 
      '-threads', '0', 
      '-f', 'mjpeg',            
      'pipe:1'                  
    ];

    this.ffmpegProcess = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });

    this.ffmpegProcess.stdout.on('data', (chunk) => {
      this.buffer = Buffer.concat([this.buffer, chunk]);
      this.processBuffer();
    });

    this.ffmpegProcess.stderr.on('data', (data) => {
      const msg = data.toString();
      if (msg.toLowerCase().includes('error')) {
         logger.error(`FFMPEG: ${msg}`);
      }
    });

    this.ffmpegProcess.on('close', (code) => {
      logger.warn(`🚀 Pro-Stream: FFMPEG closed with code ${code}`);
    });
  }

  processBuffer() {
    let soiIndex = this.buffer.indexOf(this.SOI);

    if (soiIndex === -1) {
      if (this.buffer.length > 1) {
         this.buffer = this.buffer.slice(this.buffer.length - 1);
      }
      return;
    }

    if (soiIndex > 0) {
      this.buffer = this.buffer.slice(soiIndex);
      soiIndex = 0;
    }

    let eoiIndex = this.buffer.indexOf(this.EOI, 2);
    if (eoiIndex === -1) {
      if (this.buffer.length > 5000000) { 
        this.buffer = Buffer.alloc(0);
      }
      return;
    }

    const frameData = this.buffer.slice(soiIndex, eoiIndex + 2);
    this.emit('frame', frameData);
    
    this.buffer = this.buffer.slice(eoiIndex + 2);
    this.processBuffer();
  }

  setQuality(q) {
    if (q === 'hd') {
      this.quality = 4;
      this.scale = '1280:-1'; // HD: Crisp text, but requires fast net
    } else if (q === 'sd') {
      this.quality = 8;
      this.scale = '1024:-1'; // SD: Balanced latency/readability
    } else if (q === 'low') {
      this.quality = 12;
      this.scale = '800:-1';  // Low: Absolute 0 latency, mobile tracking
    }
    
    // FFMPEG requires restart to change q:v and scaler
    if (this.ffmpegProcess) {
      this.stop();
      setTimeout(() => this.start(), 300);
    }
  }

  stop() {
    if (this.ffmpegProcess) {
      try {
        this.ffmpegProcess.kill('SIGINT');
      } catch(e) {}
      this.ffmpegProcess = null;
    }
  }
}

module.exports = new FfmpegStreamer();

