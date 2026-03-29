import React, { useState } from 'react';

interface SudoModalProps {
  path: string;
  onSubmit: (password: string) => void;
  onCancel: () => void;
  loading: boolean;
}

const SudoModal: React.FC<SudoModalProps> = ({ path, onSubmit, onCancel, loading }) => {
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(password);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h3>🔐 需要管理员权限</h3>
        <p style={{ marginBottom: '16px', fontSize: '14px', color: '#666' }}>
          访问 <code style={{ background: '#f0f0f0', padding: '2px 6px', borderRadius: '2px' }}>{path}</code> 需要提升权限
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>请输入密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="输入sudo密码"
              required
              autoFocus
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="modal-btn secondary" onClick={onCancel}>
              取消
            </button>
            <button type="submit" className="modal-btn primary" disabled={loading}>
              {loading ? '验证中...' : '确认'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SudoModal;
