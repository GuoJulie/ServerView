import React from 'react';
import { FileInfo } from '../../types';

interface ImagePreviewProps {
  file: FileInfo;
  imageUrl: string;
  onClose: () => void;
}

const ImagePreview: React.FC<ImagePreviewProps> = ({ file, imageUrl, onClose }) => {
  return (
    <div className="preview-overlay" onClick={onClose}>
      <div className="preview-container" onClick={(e) => e.stopPropagation()}>
        <button className="preview-close" onClick={onClose}>
          ✕
        </button>
        <img src={imageUrl} alt={file.name} />
        <div className="preview-info">
          📄 {file.name} | 📊 {Math.round(file.size / 1024)} KB
        </div>
      </div>
    </div>
  );
};

export default ImagePreview;
