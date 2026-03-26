const { spawn } = require('child_process');
const logger = require('./logger');
const EventEmitter = require('events');

class NativeRemoteWorker extends EventEmitter {
  constructor() {
    super();
    this.ps = null;
    this.ready = false;
    
    // Binary Frame Accumulator
    this.buffer = Buffer.alloc(0);
    this.HEADER_MARKER = Buffer.from('FRAME_START:');
    
    this.psScript = `
      Add-Type -AssemblyName System.Windows.Forms
      Add-Type -AssemblyName System.Drawing
      Add-Type -MemberDefinition '[DllImport("user32.dll")] public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);' -Name User32 -Namespace Win32

      $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
      $bmp = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
      $gfx = [System.Drawing.Graphics]::FromImage($bmp)
      $ms = New-Object System.IO.MemoryStream
      
      $encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
      $qualityParam = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]40)
      $encoderParams.Param[0] = $qualityParam
      $jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1

      $stdout = [Console]::OpenStandardOutput()
      $header = [System.Text.Encoding]::ASCII.GetBytes("FRAME_START:")
      
      [Console]::WriteLine("READY")

      while ($true) {
          $line = [Console]::ReadLine()
          if ($line -eq $null) { break }
          
          if ($line -eq "FRAME") {
              $gfx.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
              $ms.SetLength(0)
              $bmp.Save($ms, $jpegCodec, $encoderParams)
              $bytes = $ms.ToArray()
              
              # Write exact binary directly to Node avoiding base64
              $lenBytes = [System.Text.Encoding]::ASCII.GetBytes($bytes.Length.ToString() + "|")
              $stdout.Write($header, 0, $header.Length)
              $stdout.Write($lenBytes, 0, $lenBytes.Length)
              $stdout.Write($bytes, 0, $bytes.Length)
              $stdout.Flush()
          }
          elseif ($line.StartsWith("CLICK")) {
              $parts = $line.Split(' ')
              if ($parts.Length -ge 4) {
                  $rxStr = $parts[1]
                  $ryStr = $parts[2]
                  $button = $parts[3]
                  
                  $rx = [double]::Parse($rxStr, [System.Globalization.CultureInfo]::InvariantCulture)
                  $ry = [double]::Parse($ryStr, [System.Globalization.CultureInfo]::InvariantCulture)
                  
                  $x = [math]::Round($rx * $bounds.Width)
                  $y = [math]::Round($ry * $bounds.Height)
                  
                  [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point($x, $y)
                  
                  if ($button -eq 'left') {
                      [Win32.User32]::mouse_event(0x0002, 0, 0, 0, 0)
                      [Win32.User32]::mouse_event(0x0004, 0, 0, 0, 0)
                  } else {
                      [Win32.User32]::mouse_event(0x0008, 0, 0, 0, 0)
                      [Win32.User32]::mouse_event(0x0010, 0, 0, 0, 0)
                  }
              }
          }
          elseif ($line.StartsWith("MOVE")) {
              $parts = $line.Split(' ')
              if ($parts.Length -ge 3) {
                  $rxStr = $parts[1]
                  $ryStr = $parts[2]
                  $rx = [double]::Parse($rxStr, [System.Globalization.CultureInfo]::InvariantCulture)
                  $ry = [double]::Parse($ryStr, [System.Globalization.CultureInfo]::InvariantCulture)
                  $x = [math]::Round($rx * $bounds.Width)
                  $y = [math]::Round($ry * $bounds.Height)
                  [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point($x, $y)
              }
          }
          elseif ($line.StartsWith("SCROLL")) {
              $parts = $line.Split(' ')
              if ($parts.Length -ge 2) {
                  $deltaStr = $parts[1]
                  $delta = [int]::Parse($deltaStr, [System.Globalization.CultureInfo]::InvariantCulture)
                  # 0x0800 (MOUSEEVENTF_WHEEL)
                  [Win32.User32]::mouse_event(0x0800, 0, 0, $delta, 0)
              }
          }
      }
    `;
  }

  start() {
    this.ps = spawn('powershell', ['-NoProfile', '-NonInteractive', '-Command', '-']);
    
    this.ps.stdout.on('data', (chunk) => {
      // If still waiting for READY
      if (!this.ready) {
        const text = chunk.toString();
        if (text.includes("READY")) {
          this.ready = true;
          this.emit('ready');
        }
        return;
      }
      
      // Process Binary Stream
      this.buffer = Buffer.concat([this.buffer, chunk]);
      this.processBuffer();
    });

    this.ps.stderr.on('data', (data) => {
      logger.error(`NativeWorker Error: ${data.toString()}`);
    });

    this.ps.stdin.write(this.psScript + '\n');
  }

  processBuffer() {
    const idx = this.buffer.indexOf(this.HEADER_MARKER);
    if (idx === -1) return; // No header found yet

    // Find the separator '|'
    const sepIdx = this.buffer.indexOf('|', idx);
    if (sepIdx === -1) return; // Incomplete header

    // Extract length
    const lenStr = this.buffer.toString('ascii', idx + this.HEADER_MARKER.length, sepIdx);
    const frameLen = parseInt(lenStr, 10);

    // Check if we have the full chunk
    if (this.buffer.length >= sepIdx + 1 + frameLen) {
      // We have a full frame!
      const frameData = this.buffer.slice(sepIdx + 1, sepIdx + 1 + frameLen);
      
      // Emit as base64 for easy socket.io transmission
      this.emit('frame', frameData.toString('base64'));
      
      // Slice buffer to next frame
      this.buffer = this.buffer.slice(sepIdx + 1 + frameLen);
      
      // Recurse in case multiple frames are in buffer
      this.processBuffer();
    }
  }

  requestFrame() {
    if (this.ready) this.ps.stdin.write("FRAME\n");
  }

  click(rx, ry, button) {
    if (this.ready) this.ps.stdin.write(`CLICK ${rx} ${ry} ${button}\n`);
  }

  move(rx, ry) {
    if (this.ready) this.ps.stdin.write(`MOVE ${rx} ${ry}\n`);
  }

  scroll(delta) {
    // Windows mouse_event wheel delta is usually 120 per click
    if (this.ready) this.ps.stdin.write(`SCROLL ${delta}\n`);
  }
}

module.exports = new NativeRemoteWorker();
