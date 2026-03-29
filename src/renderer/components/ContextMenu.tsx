import React from 'react';
import { FileInfo } from '../../types';

interface ContextMenuProps {
  x: number;
  y: number;
  file: FileInfo | null;
  onDownload: (file: FileInfo) => void;
  onDelete: (file: FileInfo) => void;
  onRename: (file: FileInfo) => void;
  onUpload: () => void;
  onCreateFolder: () => void;
  onRefresh: () => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  file,
  onDownload,
  onDelete,
  onRename,
  onUpload,
  onCreateFolder,
  onRefresh,
}) => {
  return (
    <div
      className="context-menu"
      style={{
        left: x,
        top: y,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {file ? (
        <>
          <div className="context-menu-item" onClick={() => onDownload(file)}>
            📥 下载
          </div>
          <div className="context-menu-item" onClick={() => onRename(file)}>
            ✏️ 重命名
          </div>
          <div className="context-menu-divider"></div>
          <div className="context-menu-item danger" onClick={() => onDelete(file)}>
            🗑️ 删除
          </div>
        </>
      ) : (
        <>
          <div className="context-menu-item" onClick={onUpload}>
            📤 上传文件
          </div>
          <div className="context-menu-item" onClick={onCreateFolder}>
            📁 新建文件夹
          </div>
          <div className="context-menu-divider"></div>
          <div className="context-menu-item" onClick={onRefresh}>
            🔄 刷新
          </div>
        </>
      )}
    </div>
  );
};

export default ContextMenu;
