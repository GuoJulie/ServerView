import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  ssh: {
    connect: (config: any) => ipcRenderer.invoke('ssh:connect', config),
    disconnect: () => ipcRenderer.invoke('ssh:disconnect'),
    listFiles: (path: string) => ipcRenderer.invoke('ssh:listFiles', path),
    executeWithSudo: (command: string) => ipcRenderer.invoke('ssh:executeWithSudo', command),
  },
  file: {
    delete: (path: string, useSudo = false) => ipcRenderer.invoke('file:delete', path, useSudo),
    readImage: (path: string) => ipcRenderer.invoke('file:readImage', path),
    upload: (localPath: string, remotePath: string) => ipcRenderer.invoke('file:upload', localPath, remotePath),
    download: (remotePath: string, localPath: string) => ipcRenderer.invoke('file:download', remotePath, localPath),
    rename: (oldPath: string, newPath: string) => ipcRenderer.invoke('file:rename', oldPath, newPath),
    mkdir: (path: string) => ipcRenderer.invoke('file:mkdir', path),
  },
})
