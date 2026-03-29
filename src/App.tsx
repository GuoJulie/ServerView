import React, { useState, useEffect } from 'react'
import ConnectionPanel from './components/ConnectionPanel'
import FileBrowser from './components/FileBrowser'
import { SSHConfig, FileItem } from './types'

declare global {
  interface Window {
    electronAPI: any
  }
}

function App() {
  const [connected, setConnected] = useState(false)
  const [currentPath, setCurrentPath] = useState('/')
  const [files, setFiles] = useState<FileItem[]>([])
  const [viewMode, setViewMode] = useState<'large' | 'medium' | 'small' | 'list'>('large')
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleConnect = async (config: SSHConfig) => {
    try {
      setLoading(true)
      setError(null)
      await window.electronAPI.ssh.connect(config)
      setConnected(true)
      await loadFiles('/')
    } catch (err: any) {
      setError(err.message || 'Connection failed')
    } finally {
      setLoading(false)
    }
  }

  const handleDisconnect = async () => {
    await window.electronAPI.ssh.disconnect()
    setConnected(false)
    setFiles([])
    setCurrentPath('/')
  }

  const loadFiles = async (path: string) => {
    try {
      setLoading(true)
      const result = await window.electronAPI.ssh.listFiles(path)
      if (result.success) {
        setFiles(result.files)
        setCurrentPath(path)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load files')
    } finally {
      setLoading(false)
    }
  }

  const handleFileClick = async (file: FileItem) => {
    if (file.isDirectory) {
      const newPath = currentPath === '/' ? `/${file.name}` : `${currentPath}/${file.name}`
      await loadFiles(newPath)
    } else if (isImageFile(file.name)) {
      try {
        const result = await window.electronAPI.file.readImage(`${currentPath}/${file.name}`)
        if (result.success) {
          setPreviewImage(`data:image/png;base64,${result.data}`)
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load image')
      }
    }
  }

  const handleNavigateUp = async () => {
    if (currentPath === '/') return
    const parentPath = currentPath.split('/').slice(0, -1).join('/') || '/'
    await loadFiles(parentPath)
  }

  const isImageFile = (filename: string) => {
    const ext = filename.toLowerCase().split('.').pop()
    return ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(ext || '')
  }

  const handleDeleteFile = async (filename: string) => {
    if (!confirm(`Are you sure you want to delete ${filename}?`)) return
    try {
      await window.electronAPI.file.delete(`${currentPath}/${filename}`)
      await loadFiles(currentPath)
    } catch (err: any) {
      setError(err.message || 'Failed to delete file')
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1>ServerView - Remote File Manager</h1>
        {connected && (
          <button onClick={handleDisconnect} className="disconnect-btn">
            Disconnect
          </button>
        )}
      </header>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {!connected ? (
        <ConnectionPanel onConnect={handleConnect} loading={loading} />
      ) : (
        <div className="main-content">
          <div className="toolbar">
            <div className="path-display">
              <button onClick={handleNavigateUp} disabled={currentPath === '/'}>
                ↑ Up
              </button>
              <span className="path">{currentPath}</span>
            </div>
            <div className="view-controls">
              <button
                className={viewMode === 'large' ? 'active' : ''}
                onClick={() => setViewMode('large')}
              >
                Large Icons
              </button>
              <button
                className={viewMode === 'medium' ? 'active' : ''}
                onClick={() => setViewMode('medium')}
              >
                Medium Icons
              </button>
              <button
                className={viewMode === 'small' ? 'active' : ''}
                onClick={() => setViewMode('small')}
              >
                Small Icons
              </button>
              <button
                className={viewMode === 'list' ? 'active' : ''}
                onClick={() => setViewMode('list')}
              >
                List
              </button>
            </div>
          </div>

          {loading ? (
            <div className="loading">Loading...</div>
          ) : (
            <FileBrowser
              files={files}
              viewMode={viewMode}
              onFileClick={handleFileClick}
              selectedFiles={selectedFiles}
              onSelectFiles={setSelectedFiles}
              onDeleteFile={handleDeleteFile}
              isImageFile={isImageFile}
            />
          )}

          {previewImage && (
            <div className="image-preview-overlay" onClick={() => setPreviewImage(null)}>
              <div className="image-preview-container" onClick={(e) => e.stopPropagation()}>
                <button className="close-preview" onClick={() => setPreviewImage(null)}>
                  ×
                </button>
                <img src={previewImage} alt="Preview" className="preview-image" />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default App
