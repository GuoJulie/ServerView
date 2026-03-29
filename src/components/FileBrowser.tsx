import React from 'react'
import { FileItem } from '../types'

interface FileBrowserProps {
  files: FileItem[]
  viewMode: 'large' | 'medium' | 'small' | 'list'
  onFileClick: (file: FileItem) => void
  selectedFiles: string[]
  onSelectFiles: (files: string[]) => void
  onDeleteFile: (filename: string) => void
  isImageFile: (filename: string) => boolean
}

const FileBrowser: React.FC<FileBrowserProps> = ({
  files,
  viewMode,
  onFileClick,
  selectedFiles,
  onSelectFiles,
  onDeleteFile,
  isImageFile,
}) => {
  const getFileIcon = (file: FileItem) => {
    if (file.isDirectory) return '📁'
    if (isImageFile(file.name)) return '🖼️'
    const ext = file.name.split('.').pop()?.toLowerCase()
    switch (ext) {
      case 'pdf': return '📄'
      case 'doc': case 'docx': return '📝'
      case 'xls': case 'xlsx': return '📊'
      case 'zip': case 'rar': case 'tar': case 'gz': return '📦'
      case 'exe': case 'app': return '⚙️'
      case 'mp3': case 'wav': case 'flac': return '🎵'
      case 'mp4': case 'avi': case 'mkv': return '🎬'
      default: return '📄'
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString()
  }

  const handleFileSelect = (filename: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (e.ctrlKey) {
      if (selectedFiles.includes(filename)) {
        onSelectFiles(selectedFiles.filter((f) => f !== filename))
      } else {
        onSelectFiles([...selectedFiles, filename])
      }
    } else {
      onSelectFiles([filename])
    }
  }

  const renderLargeIcons = () => (
    <div className="file-grid large-icons">
      {files.map((file) => (
        <div
          key={file.name}
          className={`file-item ${selectedFiles.includes(file.name) ? 'selected' : ''}`}
          onClick={(e) => handleFileSelect(file.name, e)}
          onDoubleClick={() => onFileClick(file)}
        >
          <div className="file-icon">{getFileIcon(file)}</div>
          <div className="file-name" title={file.name}>
            {file.name}
          </div>
        </div>
      ))}
    </div>
  )

  const renderMediumIcons = () => (
    <div className="file-grid medium-icons">
      {files.map((file) => (
        <div
          key={file.name}
          className={`file-item ${selectedFiles.includes(file.name) ? 'selected' : ''}`}
          onClick={(e) => handleFileSelect(file.name, e)}
          onDoubleClick={() => onFileClick(file)}
        >
          <div className="file-icon">{getFileIcon(file)}</div>
          <div className="file-name" title={file.name}>
            {file.name}
          </div>
        </div>
      ))}
    </div>
  )

  const renderSmallIcons = () => (
    <div className="file-grid small-icons">
      {files.map((file) => (
        <div
          key={file.name}
          className={`file-item ${selectedFiles.includes(file.name) ? 'selected' : ''}`}
          onClick={(e) => handleFileSelect(file.name, e)}
          onDoubleClick={() => onFileClick(file)}
        >
          <div className="file-icon">{getFileIcon(file)}</div>
          <div className="file-name" title={file.name}>
            {file.name}
          </div>
        </div>
      ))}
    </div>
  )

  const renderListView = () => (
    <table className="file-list">
      <thead>
        <tr>
          <th>Name</th>
          <th>Size</th>
          <th>Modified</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {files.map((file) => (
          <tr
            key={file.name}
            className={selectedFiles.includes(file.name) ? 'selected' : ''}
            onClick={(e) => handleFileSelect(file.name, e)}
            onDoubleClick={() => onFileClick(file)}
          >
            <td>
              <span className="file-icon">{getFileIcon(file)}</span>
              {file.name}
            </td>
            <td>{file.isDirectory ? '-' : formatSize(file.size)}</td>
            <td>{formatDate(file.modifiedAt)}</td>
            <td>
              <button
                className="delete-btn"
                onClick={(e) => {
                  e.stopPropagation()
                  onDeleteFile(file.name)
                }}
              >
                🗑️
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )

  const renderView = () => {
    switch (viewMode) {
      case 'large':
        return renderLargeIcons()
      case 'medium':
        return renderMediumIcons()
      case 'small':
        return renderSmallIcons()
      case 'list':
        return renderListView()
      default:
        return renderLargeIcons()
    }
  }

  return <div className="file-browser">{renderView()}</div>
}

export default FileBrowser
