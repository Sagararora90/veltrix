const os = require('os');
const path = require('path');

const platform = os.platform(); // 'win32', 'darwin', 'linux'

const COMMANDS = {
  win32: {
    open_app: (name) => {
      const apps = {
        chrome: 'start chrome', firefox: 'start firefox', edge: 'start msedge',
        notepad: 'start notepad', calculator: 'start calc', vscode: 'code',
        explorer: 'start explorer', terminal: 'start cmd', powershell: 'start powershell',
        spotify: 'start spotify:', vlc: 'start vlc', discord: 'start discord:',
        slack: 'start slack:', paint: 'start mspaint', settings: 'start ms-settings:',
        task_manager: 'start taskmgr', whatsapp: 'start whatsapp:',
        antigravity: 'start antigravity:',
      };
      return apps[name.toLowerCase()] || `start ${name}`;
    },
    close_app: (name) => `taskkill /IM ${name}.exe /F`,
    volume_up: 'powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]175)"',
    volume_down: 'powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]174)"',
    volume_mute: 'powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]173)"',
    brightness_up: 'powershell -c "(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods).WmiSetBrightness(1, [math]::Min(100, (Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightness).CurrentBrightness + 10))"',
    brightness_down: 'powershell -c "(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods).WmiSetBrightness(1, [math]::Max(0, (Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightness).CurrentBrightness - 10))"',
    lock_screen: 'rundll32.exe user32.dll,LockWorkStation',
    shutdown: 'shutdown /s /t 60 /c "VELTRIX: Shutting down in 60 seconds"',
    restart: 'shutdown /r /t 60 /c "VELTRIX: Restarting in 60 seconds"',
    cancel_shutdown: 'shutdown /a',
    open_url: (url) => `start "" "${url}"`,
    list_files: (dir) => `dir "${dir}" /b`,
  },
  darwin: {
    open_app: (name) => {
      const apps = {
        chrome: 'open -a "Google Chrome"', firefox: 'open -a Firefox',
        safari: 'open -a Safari', calculator: 'open -a Calculator',
        vscode: 'open -a "Visual Studio Code"', finder: 'open -a Finder',
        terminal: 'open -a Terminal', spotify: 'open -a Spotify',
        discord: 'open -a Discord', slack: 'open -a Slack',
        notes: 'open -a Notes', settings: 'open -a "System Settings"',
        music: 'open -a Music',
      };
      return apps[name.toLowerCase()] || `open -a "${name}"`;
    },
    close_app: (name) => `osascript -e 'quit app "${name}"'`,
    volume_up: 'osascript -e "set volume output volume ((output volume of (get volume settings)) + 10)"',
    volume_down: 'osascript -e "set volume output volume ((output volume of (get volume settings)) - 10)"',
    volume_mute: 'osascript -e "set volume output muted true"',
    lock_screen: 'pmset displaysleepnow',
    shutdown: 'sudo shutdown -h +1',
    restart: 'sudo shutdown -r +1',
    cancel_shutdown: 'sudo killall shutdown',
    open_url: (url) => `open "${url}"`,
    list_files: (dir) => `ls "${dir}"`,
  },
  linux: {
    open_app: (name) => {
      const apps = {
        chrome: 'google-chrome', firefox: 'firefox', calculator: 'gnome-calculator',
        vscode: 'code', files: 'nautilus', terminal: 'gnome-terminal',
        spotify: 'spotify', discord: 'discord', vlc: 'vlc',
        settings: 'gnome-control-center',
      };
      return apps[name.toLowerCase()] || name;
    },
    close_app: (name) => `pkill -f ${name}`,
    volume_up: 'amixer -D pulse sset Master 10%+',
    volume_down: 'amixer -D pulse sset Master 10%-',
    volume_mute: 'amixer -D pulse sset Master toggle',
    lock_screen: 'gnome-screensaver-command -l',
    shutdown: 'shutdown -h +1',
    restart: 'shutdown -r +1',
    cancel_shutdown: 'shutdown -c',
    open_url: (url) => `xdg-open "${url}"`,
    list_files: (dir) => `ls "${dir}"`,
  },
};

// Common paths (work on all platforms)
function getSpecialPaths() {
  return {
    desktop: path.join(os.homedir(), 'Desktop'),
    downloads: path.join(os.homedir(), 'Downloads'),
    documents: path.join(os.homedir(), 'Documents'),
    home: os.homedir(),
  };
}

function getCommands() {
  return COMMANDS[platform] || COMMANDS.linux;
}

function getPlatformName() {
  const names = { win32: 'Windows', darwin: 'macOS', linux: 'Linux' };
  return names[platform] || platform;
}

function getSystemInfo() {
  return {
    platform: getPlatformName(),
    hostname: os.hostname(),
    username: os.userInfo().username,
    homedir: os.homedir(),
    arch: os.arch(),
    cpus: os.cpus().length,
    totalMemory: `${(os.totalmem() / 1073741824).toFixed(1)} GB`,
    freeMemory: `${(os.freemem() / 1073741824).toFixed(1)} GB`,
    uptime: `${(os.uptime() / 3600).toFixed(1)} hours`,
  };
}

module.exports = { getCommands, getPlatformName, getSystemInfo, getSpecialPaths, platform };
