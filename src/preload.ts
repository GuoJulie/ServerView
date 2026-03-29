import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  connectSSH: (config: any) => ipcRenderer.invoke('connect-ssh', config),
  disconnectSSH: () => ipcRenderer.invoke('disconnect-ssh'),
  listFiles: (path: string) => ipcRenderer.invoke('list-files', path),
  listFilesWithSudo: (path: string, password: string) => ipcRenderer.invoke('list-files-with-sudo', path, password),
  readFile: (path: string) => ipcRenderer.invoke('read-file', path),
  downloadFile: (remotePath: string, localPath: string) => ipcRenderer.invoke('download-file', remotePath, localPath),
  uploadFile: (localPath: string, remotePath: string) => ipcRenderer.invoke('upload-file', localPath, remotePath),
  deleteFile: (path: string) => ipcRenderer.invoke('delete-file', path),
  createDirectory: (path: string) => ipcRenderer.invoke('create-directory', path),
  renameFile: (oldPath: string, newPath: string) => ipcRenderer.invoke('rename-file', oldPath, newPath),
  showSaveDialog: (defaultPath: string) => ipcRenderer.invoke('show-save-dialog', defaultPath),
  showOpenDialog: () => ipcRenderer.invoke('show-open-dialog'),
  showMessageBox: (options: any) => ipcRenderer.invoke('show-message-box', options),
});
