import React, { useState, useEffect, useCallback } from 'react';
import { SSHConfig, FileInfo, ViewMode } from '../types';
import LoginScreen from './components/LoginScreen';
import FileBrowser from './components/FileBrowser';
import SudoModal from './components/SudoModal';
import ImagePreview from './components/ImagePreview';
import ContextMenu from './components/ContextMenu';

const App: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [currentPath, setCurrentPath] = useState('/');
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('large');
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [showSudoModal, setShowSudoModal] = useState(false);
  const [sudoPath, setSudoPath] = useState('');
  const [previewFile, setPreviewFile] = useState<FileInfo | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; file: FileInfo | null } | null>(null);
  const [connectionConfig, setConnectionConfig] = useState<SSHConfig | null>(null);

  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg', '.ico'];

  const isImageFile = (filename: string): boolean => {
    const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
    return imageExtensions.includes(ext);
  };

  const loadFiles = useCallback(async (path: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await window.electronAPI.listFiles(path);
      if (result.success && result.files) {
        setFiles(result.files);
        setCurrentPath(path);
        setSelectedFiles(new Set());
      } else if (result.needsSudo) {
        setSudoPath(path);
        setShowSudoModal(true);
      } else {
        setError(result.error || 'Failed to load files');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleConnect = async (config: SSHConfig) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await window.electronAPI.connectSSH(config);
      if (result.success) {
        setIsConnected(true);
        setConnectionConfig(config);
        loadFiles('/');
      } else {
        setError(result.error || 'Failed to connect');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    await window.electronAPI.disconnectSSH();
    setIsConnected(false);
    setFiles([]);
    setCurrentPath('/');
    setSelectedFiles(new Set());
    setConnectionConfig(null);
  };

  const handleSudoSubmit = async (password: string) => {
    setLoading(true);
    try {
      const result = await window.electronAPI.listFilesWithSudo(sudoPath, password);
      if (result.success && result.files) {
        setFiles(result.files);
        setCurrentPath(sudoPath);
        setSelectedFiles(new Set());
        setShowSudoModal(false);
      } else {
        setError(result.error || 'Failed to load files with sudo');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleFileClick = (file: FileInfo, event: React.MouseEvent) => {
    if (event.ctrlKey) {
      const newSelected = new Set(selectedFiles);
      if (newSelected.has(file.name)) {
        newSelected.delete(file.name);
      } else {
        newSelected.add(file.name);
      }
      setSelectedFiles(newSelected);
    } else {
      setSelectedFiles(new Set([file.name]));
    }
  };

  const handleFileDoubleClick = async (file: FileInfo) => {
    if (file.type === 'directory') {
      const newPath = currentPath === '/' ? `/${file.name}` : `${currentPath}/${file.name}`;
      loadFiles(newPath);
    } else if (isImageFile(file.name)) {
      await loadImagePreview(file);
    }
  };

  const loadImagePreview = async (file: FileInfo) => {
    setLoading(true);
    try {
      const filePath = currentPath === '/' ? `/${file.name}` : `${currentPath}/${file.name}`;
      const result = await window.electronAPI.readFile(filePath);
      if (result.success && result.data) {
        const blob = new Blob([result.data as any]);
        const url = URL.createObjectURL(blob);
        setPreviewImageUrl(url);
        setPreviewFile(file);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNavigateUp = () => {
    if (currentPath === '/') return;
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    const newPath = parts.length === 0 ? '/' : '/' + parts.join('/');
    loadFiles(newPath);
  };

  const handleNavigateToPath = (index: number) => {
    const parts = currentPath.split('/').filter(Boolean);
    const newParts = parts.slice(0, index + 1);
    const newPath = newParts.length === 0 ? '/' : '/' + newParts.join('/');
    loadFiles(newPath);
  };

  const handleContextMenu = (event: React.MouseEvent, file: FileInfo | null = null) => {
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY, file });
  };

  const handleDownload = async (file: FileInfo) => {
    const filePath = currentPath === '/' ? `/${file.name}` : `${currentPath}/${file.name}`;
    const result = await window.electronAPI.showSaveDialog(file.name);
    if (!result.canceled && result.filePath) {
      setLoading(true);
      try {
        await window.electronAPI.downloadFile(filePath, result.filePath);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDelete = async (file: FileInfo) => {
    const filePath = currentPath === '/' ? `/${file.name}` : `${currentPath}/${file.name}`;
    const confirm = await window.electronAPI.showMessageBox({
      type: 'warning',
      buttons: ['取消', '删除'],
      defaultId: 0,
      message: `确定要删除 "${file.name}" 吗？`,
      detail: '此操作不可撤销',
    });
    if (confirm.response === 1) {
      setLoading(true);
      try {
        await window.electronAPI.deleteFile(filePath);
        loadFiles(currentPath);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleRename = async (file: FileInfo) => {
    const newName = prompt('输入新名称:', file.name);
    if (newName && newName !== file.name) {
      const oldPath = currentPath === '/' ? `/${file.name}` : `${currentPath}/${file.name}`;
      const newPath = currentPath === '/' ? `/${newName}` : `${currentPath}/${newName}`;
      setLoading(true);
      try {
        await window.electronAPI.renameFile(oldPath, newPath);
        loadFiles(currentPath);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleCreateFolder = async () => {
    const name = prompt('输入文件夹名称:');
    if (name) {
      const newPath = currentPath === '/' ? `/${name}` : `${currentPath}/${name}`;
      setLoading(true);
      try {
        await window.electronAPI.createDirectory(newPath);
        loadFiles(currentPath);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleUpload = async () => {
    const result = await window.electronAPI.showOpenDialog();
    if (!result.canceled && result.filePaths) {
      setLoading(true);
      try {
        for (const filePath of result.filePaths) {
          const fileName = filePath.split(/[/\\]/).pop() || 'file';
          const remotePath = currentPath === '/' ? `/${fileName}` : `${currentPath}/${fileName}`;
          await window.electronAPI.uploadFile(filePath, remotePath);
        }
        loadFiles(currentPath);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  useEffect(() => {
    if (previewImageUrl) {
      return () => URL.revokeObjectURL(previewImageUrl);
    }
  }, [previewImageUrl]);

  if (!isConnected) {
    return <LoginScreen onConnect={handleConnect} loading={loading} error={error} />;
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>📁 ServerView</h1>
        <div className="path-bar">
          <button className="view-btn" onClick={handleNavigateUp} disabled={currentPath === '/'}>
            ⬆️
          </button>
          <div className="path-segments">
            <span className="path-segment" onClick={() => handleNavigateToPath(-1)}>/</span>
            {currentPath.split('/').filter(Boolean).map((segment, index) => (
              <React.Fragment key={index}>
                <span className="path-separator">/</span>
                <span className="path-segment" onClick={() => handleNavigateToPath(index)}>
                  {segment}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>
        <div className="view-controls">
          <button
            className={`view-btn ${viewMode === 'extraLarge' ? 'active' : ''}`}
            onClick={() => setViewMode('extraLarge')}
            title="超大图标"
          >
            🔲
          </button>
          <button
            className={`view-btn ${viewMode === 'large' ? 'active' : ''}`}
            onClick={() => setViewMode('large')}
            title="大图标"
          >
            ◼️
          </button>
          <button
            className={`view-btn ${viewMode === 'medium' ? 'active' : ''}`}
            onClick={() => setViewMode('medium')}
            title="中图标"
          >
            ▫️
          </button>
          <button
            className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
            title="列表"
          >
            ☰
          </button>
        </div>
        <button className="disconnect-btn" onClick={handleDisconnect}>
          断开连接
        </button>
      </header>

      <div className="toolbar">
        <button className="toolbar-btn" onClick={handleUpload}>
          📤 上传
        </button>
        <button className="toolbar-btn" onClick={handleCreateFolder}>
          📁 新建文件夹
        </button>
      </div>

      <div className="main-content">
        <aside className="sidebar">
          <div className="sidebar-section">
            <h3>快速访问</h3>
            <div className="quick-item" onClick={() => loadFiles('/')}>
              <span>🖥️</span> 根目录
            </div>
            <div className="quick-item" onClick={() => loadFiles('/home')}>
              <span>🏠</span> Home
            </div>
            {connectionConfig && (
              <div className="quick-item" onClick={() => loadFiles(`/home/${connectionConfig.username}`)}>
                <span>👤</span> {connectionConfig.username}
              </div>
            )}
          </div>
        </aside>

        <FileBrowser
          files={files}
          viewMode={viewMode}
          loading={loading}
          selectedFiles={selectedFiles}
          onFileClick={handleFileClick}
          onFileDoubleClick={handleFileDoubleClick}
          onContextMenu={handleContextMenu}
        />
      </div>

      <div className="status-bar">
        <span>路径: {currentPath}</span>
        <span>{files.length} 个项目</span>
      </div>

      {showSudoModal && (
        <SudoModal
          path={sudoPath}
          onSubmit={handleSudoSubmit}
          onCancel={() => setShowSudoModal(false)}
          loading={loading}
        />
      )}

      {previewFile && previewImageUrl && (
        <ImagePreview
          file={previewFile}
          imageUrl={previewImageUrl}
          onClose={() => {
            setPreviewFile(null);
            setPreviewImageUrl(null);
          }}
        />
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          file={contextMenu.file}
          onDownload={handleDownload}
          onDelete={handleDelete}
          onRename={handleRename}
          onUpload={handleUpload}
          onCreateFolder={handleCreateFolder}
          onRefresh={() => loadFiles(currentPath)}
        />
      )}

      {error && (
        <div className="error-message" style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 1000 }}>
          {error}
          <button onClick={() => setError(null)} style={{ marginLeft: 10 }}>×</button>
        </div>
      )}
    </div>
  );
};

export default App;
