import React, { useState } from 'react';
import { SSHConfig } from '../../types';

interface LoginScreenProps {
  onConnect: (config: SSHConfig) => void;
  loading: boolean;
  error: string | null;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onConnect, loading, error }) => {
  const [authMethod, setAuthMethod] = useState<'password' | 'key'>('password');
  const [host, setHost] = useState('');
  const [port, setPort] = useState(22);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [passphrase, setPassphrase] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const config: SSHConfig = {
      host,
      port,
      username,
      ...(authMethod === 'password' 
        ? { password } 
        : { privateKey, passphrase: passphrase || undefined }),
    };
    onConnect(config);
  };

  return (
    <div className="login-screen">
      <div className="login-card">
        <h2>🔗 连接服务器</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>主机地址</label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="例如: 192.168.1.100"
                required
              />
            </div>
            <div className="form-group">
              <label>端口</label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(parseInt(e.target.value) || 22)}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label>用户名</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="例如: root"
              required
            />
          </div>

          <div className="auth-tabs">
            <div
              className={`auth-tab ${authMethod === 'password' ? 'active' : ''}`}
              onClick={() => setAuthMethod('password')}
            >
              密码认证
            </div>
            <div
              className={`auth-tab ${authMethod === 'key' ? 'active' : ''}`}
              onClick={() => setAuthMethod('key')}
            >
              密钥认证
            </div>
          </div>

          {authMethod === 'password' ? (
            <div className="form-group">
              <label>密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="输入密码"
                required
              />
            </div>
          ) : (
            <>
              <div className="form-group">
                <label>私钥路径</label>
                <input
                  type="text"
                  value={privateKey}
                  onChange={(e) => setPrivateKey(e.target.value)}
                  placeholder="例如: ~/.ssh/id_rsa"
                  required
                />
              </div>
              <div className="form-group">
                <label>密钥密码 (可选)</label>
                <input
                  type="password"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="如果密钥有密码"
                />
              </div>
            </>
          )}

          <button type="submit" className="connect-btn" disabled={loading}>
            {loading ? '连接中...' : '连接'}
          </button>

          {error && <div className="error-message">{error}</div>}
        </form>
      </div>
    </div>
  );
};

export default LoginScreen;
