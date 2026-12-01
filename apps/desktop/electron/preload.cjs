const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('smartHRDesktop', {
  platform: process.platform,
  version: '1.0.0',
});
