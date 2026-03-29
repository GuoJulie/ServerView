import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'node:path'
import { Client } from 'ssh2'

process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = 'true'

let mainWindow: BrowserWindow | null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow()
  }
})

// SSH Connection handlers
let sshClient: Client | null = null

ipcMain.handle('ssh:connect', async (_, config: any) => {
  return new Promise((resolve, reject) => {
    sshClient = new Client()
    sshClient
      .on('ready', () => {
        resolve({ success: true, message: 'Connected successfully' })
      })
      .on('error', (err) => {
        reject({ success: false, message: err.message })
      })
      .connect(config)
  })
})

ipcMain.handle('ssh:listFiles', async (_, path: string) => {
  return new Promise((resolve, reject) => {
    if (!sshClient) {
      reject({ success: false, message: 'Not connected' })
      return
    }

    sshClient.sftp((err, sftp) => {
      if (err) {
        reject({ success: false, message: err.message })
        return
      }

      sftp.readdir(path, (err, list) => {
        if (err) {
          reject({ success: false, message: err.message })
          return
        }

        const files = list.map((item) => ({
          name: item.filename,
          isDirectory: item.longname.startsWith('d'),
          size: item.attrs.size,
          modifiedAt: item.attrs.mtime * 1000,
          permissions: item.longname,
        }))

        resolve({ success: true, files })
      })
    })
  })
})

ipcMain.handle('ssh:disconnect', () => {
  if (sshClient) {
    sshClient.end()
    sshClient = null
  }
  return { success: true }
})

// File operations
ipcMain.handle('file:delete', async (_, path: string, useSudo = false) => {
  return new Promise((resolve, reject) => {
    if (!sshClient) {
      reject({ success: false, message: 'Not connected' })
      return
    }

    if (useSudo) {
      // Use sudo for elevated permissions
      sshClient.exec(`sudo rm -f "${path}"`, (err, stream) => {
        if (err) {
          reject({ success: false, message: err.message })
          return
        }
        
        let output = ''
        stream.on('data', (data) => {
          output += data.toString()
        }).on('close', (code) => {
          if (code === 0) {
            resolve({ success: true })
          } else {
            reject({ success: false, message: `Command failed with code ${code}: ${output}` })
          }
        })
      })
    } else {
      sshClient.sftp((err, sftp) => {
        if (err) {
          reject({ success: false, message: err.message })
          return
        }

        sftp.unlink(path, (err) => {
          if (err) {
            reject({ success: false, message: err.message, needsSudo: true })
            return
          }
          resolve({ success: true })
        })
      })
    }
  })
})

ipcMain.handle('file:readImage', async (_, path: string) => {
  return new Promise((resolve, reject) => {
    if (!sshClient) {
      reject({ success: false, message: 'Not connected' })
      return
    }

    sshClient.sftp((err, sftp) => {
      if (err) {
        reject({ success: false, message: err.message })
        return
      }

      sftp.readFile(path, (err, data) => {
        if (err) {
          reject({ success: false, message: err.message })
          return
        }
        const base64 = data.toString('base64')
        resolve({ success: true, data: base64 })
      })
    })
  })
})

// Sudo command execution for elevated permissions
ipcMain.handle('ssh:executeWithSudo', async (_, command: string) => {
  return new Promise((resolve, reject) => {
    if (!sshClient) {
      reject({ success: false, message: 'Not connected' })
      return
    }

    sshClient.exec(`sudo ${command}`, (err, stream) => {
      if (err) {
        reject({ success: false, message: err.message })
        return
      }
      
      let output = ''
      stream.on('data', (data) => {
        output += data.toString()
      }).on('close', (code) => {
        if (code === 0) {
          resolve({ success: true, output })
        } else {
          reject({ success: false, message: `Command failed with code ${code}: ${output}` })
        }
      })
    })
  })
})

// File upload
ipcMain.handle('file:upload', async (_, localPath: string, remotePath: string) => {
  return new Promise((resolve, reject) => {
    if (!sshClient) {
      reject({ success: false, message: 'Not connected' })
      return
    }

    sshClient.sftp((err, sftp) => {
      if (err) {
        reject({ success: false, message: err.message })
        return
      }

      sftp.fastPut(localPath, remotePath, (err) => {
        if (err) {
          reject({ success: false, message: err.message })
          return
        }
        resolve({ success: true })
      })
    })
  })
})

// File download
ipcMain.handle('file:download', async (_, remotePath: string, localPath: string) => {
  return new Promise((resolve, reject) => {
    if (!sshClient) {
      reject({ success: false, message: 'Not connected' })
      return
    }

    sshClient.sftp((err, sftp) => {
      if (err) {
        reject({ success: false, message: err.message })
        return
      }

      sftp.fastGet(remotePath, localPath, (err) => {
        if (err) {
          reject({ success: false, message: err.message })
          return
        }
        resolve({ success: true })
      })
    })
  })
})

// File rename
ipcMain.handle('file:rename', async (_, oldPath: string, newPath: string) => {
  return new Promise((resolve, reject) => {
    if (!sshClient) {
      reject({ success: false, message: 'Not connected' })
      return
    }

    sshClient.sftp((err, sftp) => {
      if (err) {
        reject({ success: false, message: err.message })
        return
      }

      sftp.rename(oldPath, newPath, (err) => {
        if (err) {
          reject({ success: false, message: err.message })
          return
        }
        resolve({ success: true })
      })
    })
  })
})

// Create directory
ipcMain.handle('file:mkdir', async (_, path: string) => {
  return new Promise((resolve, reject) => {
    if (!sshClient) {
      reject({ success: false, message: 'Not connected' })
      return
    }

    sshClient.sftp((err, sftp) => {
      if (err) {
        reject({ success: false, message: err.message })
        return
      }

      sftp.mkdir(path, (err) => {
        if (err) {
          reject({ success: false, message: err.message })
          return
        }
        resolve({ success: true })
      })
    })
  })
})
