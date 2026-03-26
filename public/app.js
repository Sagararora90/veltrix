const socket = io();

// UI Elements
const logContainer = document.getElementById('log-container');
const memoryContainer = document.getElementById('memory-container');
const cpuVal = document.getElementById('cpu-val');
const cpuBar = document.getElementById('cpu-bar');
const ramVal = document.getElementById('ram-val');
const ramBar = document.getElementById('ram-bar');

// Stats Logic
socket.on('stats_update', (stats) => {
  cpuVal.innerText = `${stats.cpu}%`;
  cpuBar.style.width = `${stats.cpu}%`;
  ramVal.innerText = `${stats.ram}%`;
  ramBar.style.width = `${stats.ram}%`;
});

// Logging Logic
socket.on('log', (data) => {
  const row = document.createElement('div');
  row.className = 'log-row';
  
  const ts = new Date().toLocaleTimeString([], { hour12: false });
  let msg = data.message || '';
  if (typeof msg === 'string') msg = msg.replace(/\n/g, '<br>');

  row.innerHTML = `
    <div class="log-ts">[${ts}]</div>
    <div class="log-txt log-lvl-${data.level || 'info'}">
      <span class="ico">${data.icon || '•'}</span> ${msg}
    </div>
  `;
  
  logContainer.appendChild(row);
  logContainer.scrollTop = logContainer.scrollHeight;
});

// Memory Logic
socket.on('memory_update', (memory) => {
  memoryContainer.innerHTML = '';
  Object.entries(memory).forEach(([key, val]) => {
    const item = document.createElement('div');
    item.className = 'memory-item';
    item.innerHTML = `
      <div style="color: #2dd4bf; font-size: 0.7rem; margin-bottom: 2px;">${key.toUpperCase()}</div>
      <div style="font-size: 0.85rem;">${typeof val === 'object' ? 'Structured Data' : val}</div>
    `;
    memoryContainer.appendChild(item);
  });
});
