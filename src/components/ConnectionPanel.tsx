import React, { useState } from 'react'
import { SSHConfig } from '../types'

interface ConnectionPanelProps {
  onConnect: (config: SSHConfig) => void
  loading: boolean
}

const ConnectionPanel: React.FC<ConnectionPanelProps> = ({ onConnect, loading }) => {
  const [config, setConfig] = useState<SSHConfig>({
    host: '',
    port: 22,
    username: '',
    password: '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onConnect(config)
  }

  return (
    <div className="connection-panel">
      <h2>Connect to Server</h2>
      <form onSubmit={handleSubmit} className="connection-form">
        <div className="form-group">
          <label>Host:</label>
          <input
            type="text"
            value={config.host}
            onChange={(e) => setConfig({ ...config, host: e.target.value })}
            placeholder="e.g., 192.168.1.100"
            required
          />
        </div>
        <div className="form-group">
          <label>Port:</label>
          <input
            type="number"
            value={config.port}
            onChange={(e) => setConfig({ ...config, port: parseInt(e.target.value) || 22 })}
            placeholder="22"
          />
        </div>
        <div className="form-group">
          <label>Username:</label>
          <input
            type="text"
            value={config.username}
            onChange={(e) => setConfig({ ...config, username: e.target.value })}
            placeholder="root"
            required
          />
        </div>
        <div className="form-group">
          <label>Password:</label>
          <input
            type="password"
            value={config.password}
            onChange={(e) => setConfig({ ...config, password: e.target.value })}
            placeholder="••••••••"
            required
          />
        </div>
        <button type="submit" className="connect-btn" disabled={loading}>
          {loading ? 'Connecting...' : 'Connect'}
        </button>
      </form>
    </div>
  )
}

export default ConnectionPanel
