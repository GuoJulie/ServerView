export interface SSHConfig {
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
  passphrase?: string;
}

export interface FileInfo {
  name: string;
  type: 'file' | 'directory' | 'symlink';
  size: number;
  modifyTime: number;
  accessTime: number;
  permissions: string;
  owner: string;
  group: string;
}

export type ViewMode = 'extraLarge' | 'large' | 'medium' | 'small' | 'list';

declare global {
  interface Window {
    electronAPI: {
      connectSSH: (config: SSHConfig) => Promise<{ success: boolean; error?: string }>;
      disconnectSSH: () => Promise<{ success: boolean; error?: string }>;
      listFiles: (path: string) => Promise<{ success: boolean; files?: FileInfo[]; error?: string; needsSudo?: boolean; path?: string }>;
      listFilesWithSudo: (path: string, password: string) => Promise<{ success: boolean; files?: FileInfo[]; error?: string }>;
      readFile: (path: string) => Promise<{ success: boolean; data?: Buffer; error?: string }>;
      downloadFile: (remotePath: string, localPath: string) => Promise<{ success: boolean; error?: string }>;
      uploadFile: (localPath: string, remotePath: string) => Promise<{ success: boolean; error?: string }>;
      deleteFile: (path: string) => Promise<{ success: boolean; error?: string }>;
      createDirectory: (path: string) => Promise<{ success: boolean; error?: string }>;
      renameFile: (oldPath: string, newPath: string) => Promise<{ success: boolean; error?: string }>;
      showSaveDialog: (defaultPath: string) => Promise<{ canceled: boolean; filePath?: string }>;
      showOpenDialog: () => Promise<{ canceled: boolean; filePaths?: string[] }>;
      showMessageBox: (options: any) => Promise<{ response: number }>;
    };
  }
}
