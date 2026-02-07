import React from 'react'

function Header({ activeTab, onTabChange, systemStatus, loading }) {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'markets', label: 'Markets', icon: '📈' },
    { id: 'smart-money', label: 'Smart Money', icon: '🧠' },
    { id: 'signals', label: 'Signals', icon: '⚡' }
  ]

  const getStatusColor = () => {
    if (!systemStatus) return 'var(--text-muted)'
    switch (systemStatus.status) {
      case 'healthy': return 'var(--success-color)'
      case 'degraded': return 'var(--warning-color)'
      case 'starting': return 'var(--primary-color)'
      default: return 'var(--danger-color)'
    }
  }

  return (
    <header className="header">
      <div className="container header-content">
        <div className="logo">
          <div className="logo-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 17L12 22L22 17" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 12L12 17L22 12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span>Smart Money Tracker</span>
        </div>

        <nav className="nav">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`nav-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => onTabChange(tab.id)}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="status-indicator">
          <div className="status-dot" style={{ background: getStatusColor() }}></div>
          <span>{loading ? 'Loading...' : systemStatus?.status || 'Unknown'}</span>
        </div>
      </div>
    </header>
  )
}

export default Header
