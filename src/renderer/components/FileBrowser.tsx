import React from 'react';
import { FileInfo, ViewMode } from '../../types';

interface FileBrowserProps {
  files: FileInfo[];
  viewMode: ViewMode;
  loading: boolean;
  selectedFiles: Set<string>;
  onFileClick: (file: FileInfo, event: React.MouseEvent) => void;
  onFileDoubleClick: (file: FileInfo) => void;
  onContextMenu: (event: React.MouseEvent, file: FileInfo | null) => void;
}

const FileBrowser: React.FC<FileBrowserProps> = ({
  files,
  viewMode,
  loading,
  selectedFiles,
  onFileClick,
  onFileDoubleClick,
  onContextMenu,
}) => {
  const getFileIcon = (file: FileInfo): string => {
    if (file.type === 'directory') return '📁';
    
    const ext = file.name.toLowerCase().substring(file.name.lastIndexOf('.') + 1);
    
    const iconMap: Record<string, string> = {
      jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🖼️', bmp: '🖼️', webp: '🖼️', svg: '🖼️', ico: '🖼️',
      pdf: '📄',
      doc: '📝', docx: '📝',
      xls: '📊', xlsx: '📊',
      ppt: '📽️', pptx: '📽️',
      zip: '📦', rar: '📦', '7z': '📦', tar: '📦', gz: '📦',
      mp4: '🎥', mov: '🎥', avi: '🎥', mkv: '🎥',
      mp3: '🎵', wav: '🎵', flac: '🎵',
      txt: '📃', md: '📃',
      json: '📋', xml: '📋', yaml: '📋', yml: '📋',
      js: '💻', ts: '💻', jsx: '💻', tsx: '💻', html: '💻', css: '💻', py: '💻', java: '💻',
      sh: '⚙️', bat: '⚙️',
    };
    
    return iconMap[ext] || '📄';
  };

  const formatSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDate = (timestamp: number): string => {
    return new Date(timestamp * 1000).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="file-browser">
        <div className="loading">
          <div className="loading-spinner"></div>
          加载中...
        </div>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div 
        className="file-browser" 
        onContextMenu={(e) => onContextMenu(e, null)}
      >
        <div className="empty-state">
          <div className="empty-state-icon">📂</div>
          <p>此文件夹为空</p>
        </div>
      </div>
    );
  }

  const sortedFiles = [...files].sort((a, b) => {
    if (a.type === 'directory' && b.type !== 'directory') return -1;
    if (a.type !== 'directory' && b.type === 'directory') return 1;
    return a.name.localeCompare(b.name);
  });

  if (viewMode === 'list') {
    return (
      <div className="file-browser" onContextMenu={(e) => onContextMenu(e, null)}>
        <div className="file-list">
          <div className="file-list-header">
            <span>名称</span>
            <span>大小</span>
            <span>修改日期</span>
            <span>权限</span>
          </div>
          {sortedFiles.map((file) => (
            <div
              key={file.name}
              className={`file-list-item ${selectedFiles.has(file.name) ? 'selected' : ''}`}
              onClick={(e) => onFileClick(file, e)}
              onDoubleClick={() => onFileDoubleClick(file)}
              onContextMenu={(e) => {
                e.stopPropagation();
                onContextMenu(e, file);
              }}
            >
              <div className="file-list-name">
                <span style={{ fontSize: '20px' }}>{getFileIcon(file)}</span>
                <span>{file.name}</span>
              </div>
              <span>{file.type === 'directory' ? '-' : formatSize(file.size)}</span>
              <span>{formatDate(file.modifyTime)}</span>
              <span>{file.permissions}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const iconSizes: Record<ViewMode, { icon: string; grid: string }> = {
    extraLarge: { icon: '48px', grid: 'extraLarge' },
    large: { icon: '36px', grid: 'large' },
    medium: { icon: '28px', grid: 'medium' },
    small: { icon: '20px', grid: 'small' },
    list: { icon: '20px', grid: 'list' },
  };

  return (
    <div 
      className="file-browser" 
      onContextMenu={(e) => onContextMenu(e, null)}
    >
      <div className={`file-grid ${iconSizes[viewMode].grid}`}>
        {sortedFiles.map((file) => (
          <div
            key={file.name}
            className={`file-item ${selectedFiles.has(file.name) ? 'selected' : ''}`}
            onClick={(e) => onFileClick(file, e)}
            onDoubleClick={() => onFileDoubleClick(file)}
            onContextMenu={(e) => {
              e.stopPropagation();
              onContextMenu(e, file);
            }}
          >
            <div className="file-icon" style={{ fontSize: iconSizes[viewMode].icon }}>
              {getFileIcon(file)}
            </div>
            <div className="file-name">{file.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FileBrowser;
