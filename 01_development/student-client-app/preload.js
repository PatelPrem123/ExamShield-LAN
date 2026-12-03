const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  connectToServer: (serverUrl) => ipcRenderer.send('connect_to_server', serverUrl)
});
