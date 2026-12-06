const { app, BrowserWindow, net, protocol, session, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const isDev = !app.isPackaged;
const DEV_ORIGIN = 'http://localhost:5174';
const PROD_ORIGIN = 'app://smarthr';

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

function isSafeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 980,
    minHeight: 680,
    title: 'SmartHR Studio',
    backgroundColor: '#F5F6FF',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      additionalArguments: [`--smarthr-version=${app.getVersion()}`],
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    const allowed = isDev
      ? targetUrl.startsWith(DEV_ORIGIN)
      : targetUrl.startsWith(`${PROD_ORIGIN}/`);
    if (!allowed) {
      event.preventDefault();
      if (isSafeExternalUrl(targetUrl)) {
        shell.openExternal(targetUrl);
      }
    }
  });

  if (isDev) {
    mainWindow.loadURL(DEV_ORIGIN);
  } else {
    mainWindow.loadURL(`${PROD_ORIGIN}/index.html`);
  }
}

app.whenReady().then(() => {
  if (!isDev) {
    const distRoot = path.resolve(__dirname, '../dist');

    protocol.handle('app', (request) => {
      try {
        const reqUrl = new URL(request.url);
        let relPath = decodeURIComponent(reqUrl.pathname || '/');
        if (relPath === '/' || relPath === '') {
          relPath = '/index.html';
        }
        const resolved = path.resolve(distRoot, `.${relPath}`);
        if (
          !resolved.startsWith(distRoot + path.sep) &&
          resolved !== path.join(distRoot, 'index.html')
        ) {
          return new Response('Not Found', { status: 404 });
        }
        return net.fetch(pathToFileURL(resolved).toString());
      } catch {
        return new Response('Bad Request', { status: 400 });
      }
    });

    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      if (!details.url.startsWith(`${PROD_ORIGIN}/`)) {
        callback({ responseHeaders: details.responseHeaders });
        return;
      }
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [
            "default-src 'self' app:; script-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.github.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none';",
          ],
        },
      });
    });
  }

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
