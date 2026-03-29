import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import { SSHService } from './services/sshService';

let mainWindow: BrowserWindow | null = null;
let sshService: SSHService | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    icon: path.join(__dirname, '../assets/icon.png'),
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (sshService) {
      sshService.disconnect();
    }
  });
}

app.whenReady().then(() => {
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

ipcMain.handle('connect-ssh', async (event, config) => {
  try {
    sshService = new SSHService();
    await sshService.connect(config);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('disconnect-ssh', async () => {
  try {
    if (sshService) {
      sshService.disconnect();
      sshService = null;
    }
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('list-files', async (event, path) => {
  try {
    if (!sshService) {
      throw new Error('Not connected to server');
    }
    const files = await sshService.listFiles(path);
    return { success: true, files };
  } catch (error: any) {
    if (error.message.includes('Permission denied') || error.message.includes('EACCES')) {
      return { success: false, error: 'Permission denied', needsSudo: true, path };
    }
    return { success: false, error: error.message };
  }
});

ipcMain.handle('list-files-with-sudo', async (event, path, password) => {
  try {
    if (!sshService) {
      throw new Error('Not connected to server');
    }
    const files = await sshService.listFilesWithSudo(path, password);
    return { success: true, files };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('read-file', async (event, path) => {
  try {
    if (!sshService) {
      throw new Error('Not connected to server');
    }
    const data = await sshService.readFile(path);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('download-file', async (event, remotePath, localPath) => {
  try {
    if (!sshService) {
      throw new Error('Not connected to server');
    }
    await sshService.downloadFile(remotePath, localPath);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('upload-file', async (event, localPath, remotePath) => {
  try {
    if (!sshService) {
      throw new Error('Not connected to server');
    }
    await sshService.uploadFile(localPath, remotePath);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('delete-file', async (event, path) => {
  try {
    if (!sshService) {
      throw new Error('Not connected to server');
    }
    await sshService.deleteFile(path);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('create-directory', async (event, path) => {
  try {
    if (!sshService) {
      throw new Error('Not connected to server');
    }
    await sshService.createDirectory(path);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('rename-file', async (event, oldPath, newPath) => {
  try {
    if (!sshService) {
      throw new Error('Not connected to server');
    }
    await sshService.renameFile(oldPath, newPath);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('show-save-dialog', async (event, defaultPath) => {
  if (!mainWindow) return { canceled: true };
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath,
  });
  return result;
});

ipcMain.handle('show-open-dialog', async (event) => {
  if (!mainWindow) return { canceled: true, filePaths: [] };
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile', 'multiSelections'],
  });
  return result;
});

ipcMain.handle('show-message-box', async (event, options) => {
  if (!mainWindow) return { response: 0 };
  const result = await dialog.showMessageBox(mainWindow, options);
  return result;
});
