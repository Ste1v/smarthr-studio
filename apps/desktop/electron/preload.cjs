const { contextBridge } = require('electron');

const versionArg = process.argv.find((arg) => arg.startsWith('--smarthr-version='));
const appVersion = versionArg ? versionArg.slice('--smarthr-version='.length) : '1.0.12';

contextBridge.exposeInMainWorld('smartHRDesktop', {
  platform: process.platform,
  arch: process.arch,
  version: appVersion,
});
