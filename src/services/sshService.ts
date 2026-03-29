import { Client } from 'ssh2';
import SftpClient from 'ssh2-sftp-client';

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

export class SSHService {
  private client: Client;
  private sftp: SftpClient;
  private connected: boolean = false;

  constructor() {
    this.client = new Client();
    this.sftp = new SftpClient();
  }

  async connect(config: SSHConfig): Promise<void> {
    return new Promise((resolve, reject) => {
      const connectConfig: any = {
        host: config.host,
        port: config.port || 22,
        username: config.username,
      };

      if (config.privateKey) {
        connectConfig.privateKey = config.privateKey;
        if (config.passphrase) {
          connectConfig.passphrase = config.passphrase;
        }
      } else if (config.password) {
        connectConfig.password = config.password;
      } else {
        reject(new Error('Either password or privateKey must be provided'));
        return;
      }

      this.client.on('ready', () => {
        this.sftp.connect({
          host: config.host,
          port: config.port || 22,
          username: config.username,
          password: config.password,
          privateKey: config.privateKey,
          passphrase: config.passphrase,
        }).then(() => {
          this.connected = true;
          resolve();
        }).catch(reject);
      });

      this.client.on('error', reject);
      this.client.connect(connectConfig);
    });
  }

  disconnect(): void {
    if (this.connected) {
      this.sftp.end().catch(() => {});
      this.client.end();
      this.connected = false;
    }
  }

  async listFiles(path: string): Promise<FileInfo[]> {
    const files = await this.sftp.list(path);
    return files.map(file => ({
      name: file.name,
      type: file.type as 'file' | 'directory' | 'symlink',
      size: file.size,
      modifyTime: file.modifyTime,
      accessTime: file.accessTime,
      permissions: file.rights?.user || '',
      owner: file.owner || '',
      group: file.group || '',
    }));
  }

  async listFilesWithSudo(path: string, password: string): Promise<FileInfo[]> {
    return new Promise((resolve, reject) => {
      const command = `echo '${password.replace(/'/g, "'\\''")}' | sudo -S ls -la --time-style=+%s "${path.replace(/"/g, '\\"')}"`;
      
      this.client.exec(command, (err, stream) => {
        if (err) {
          reject(err);
          return;
        }

        let output = '';
        let error = '';

        stream.on('data', (data: Buffer) => {
          output += data.toString();
        });

        stream.stderr.on('data', (data: Buffer) => {
          error += data.toString();
        });

        stream.on('close', (code: number) => {
          if (code !== 0) {
            reject(new Error(error || `Command failed with code ${code}`));
            return;
          }

          try {
            const lines = output.trim().split('\n');
            const files: FileInfo[] = [];

            for (const line of lines) {
              const parts = line.trim().split(/\s+/);
              if (parts.length < 9 || parts[0] === 'total') continue;

              const name = parts.slice(8).join(' ');
              if (name === '.' || name === '..') continue;

              const type = parts[0][0] === 'd' ? 'directory' : parts[0][0] === 'l' ? 'symlink' : 'file';
              const size = parseInt(parts[4]) || 0;
              const modifyTime = parseInt(parts[6]) || 0;

              files.push({
                name,
                type,
                size,
                modifyTime,
                accessTime: modifyTime,
                permissions: parts[0],
                owner: parts[2],
                group: parts[3],
              });
            }

            resolve(files);
          } catch (parseError: any) {
            reject(parseError);
          }
        });
      });
    });
  }

  async readFile(path: string): Promise<Buffer> {
    return await this.sftp.get(path);
  }

  async downloadFile(remotePath: string, localPath: string): Promise<void> {
    await this.sftp.fastGet(remotePath, localPath);
  }

  async uploadFile(localPath: string, remotePath: string): Promise<void> {
    await this.sftp.fastPut(localPath, remotePath);
  }

  async deleteFile(path: string): Promise<void> {
    const stats = await this.sftp.stat(path);
    if (stats.isDirectory()) {
      await this.sftp.rmdir(path, true);
    } else {
      await this.sftp.delete(path);
    }
  }

  async createDirectory(path: string): Promise<void> {
    await this.sftp.mkdir(path, true);
  }

  async renameFile(oldPath: string, newPath: string): Promise<void> {
    await this.sftp.rename(oldPath, newPath);
  }

  async executeCommand(command: string): Promise<string> {
    return new Promise((resolve, reject) => {
      this.client.exec(command, (err, stream) => {
        if (err) {
          reject(err);
          return;
        }

        let output = '';
        stream.on('data', (data: Buffer) => {
          output += data.toString();
        });

        stream.on('close', (code: number) => {
          if (code !== 0) {
            reject(new Error(`Command failed with code ${code}`));
            return;
          }
          resolve(output);
        });
      });
    });
  }
}
