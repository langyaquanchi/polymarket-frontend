import React, { useState, useEffect } from 'react'
import { api, wsService } from '../services/api'

function SignalsView() {
  const [signals, setSignals] = useState([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('all')
  const [wsConnected, setWsConnected] = useState(false)

  useEffect(() => {
    fetchSignals()

    // Connect to WebSocket for real-time signals
    wsService.connectToSignals((signal) => {
      setSignals(prev => [signal, ...prev].slice(0, 100))
    })

    setWsConnected(true)

    return () => {
      wsService.disconnect()
    }
  }, [])

  const fetchSignals = async () => {
    setLoading(true)
    try {
      const params = { limit: 100 }
      if (typeFilter !== 'all') {
        params.type = typeFilter
      }

      const data = await api.getSignals(params)
      setSignals(data)
    } catch (error) {
      console.error('Failed to fetch signals:', error)
      setSignals([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSignals()
  }, [typeFilter])

  const filteredSignals = signals.filter(signal => {
    if (typeFilter === 'all') return true
    return signal.type === typeFilter
  })

  const formatAddress = (addr) => {
    if (!addr) return ''
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  const formatTime = (timestamp) => {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now - date

    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return date.toLocaleDateString()
  }

  const getSignalIcon = (type) => {
    switch (type) {
      case 'early_pricing': return '🚀'
      case 'consensus_change': return '🔄'
      case 'risk_confirmation': return '⚠️'
      default: return '⚡'
    }
  }

  const getSignalDescription = (signal) => {
    switch (signal.type) {
      case 'early_pricing':
        return 'Early positioning detected before market consensus'
      case 'consensus_change':
        return 'Significant shift in market sentiment detected'
      case 'risk_confirmation':
        return 'Confirmation of risk/reward ratio near resolution'
      default:
        return signal.description || 'Smart money activity detected'
    }
  }

  const getConfidenceLevel = (score) => {
    if (score >= 0.8) return { label: 'High', color: 'var(--success-color)' }
    if (score >= 0.5) return { label: 'Medium', color: 'var(--warning-color)' }
    return { label: 'Low', color: 'var(--text-muted)' }
  }

  return (
    <div className="signals-view fade-in">
      <div className="page-header">
        <h1 className="page-title">Signals</h1>
        <p className="page-description">
          Real-time smart money detection signals
          {wsConnected && (
            <span style={{ marginLeft: 16, color: 'var(--success-color)' }}>
              ● Live
            </span>
          )}
        </p>
      </div>

      {/* Filters */}
      <div style={{ marginBottom: 24 }}>
        <div className="nav" style={{ gap: 4 }}>
          {['all', 'early_pricing', 'consensus_change', 'risk_confirmation'].map(type => (
            <button
              key={type}
              className={`nav-btn ${typeFilter === type ? 'active' : ''}`}
              onClick={() => setTypeFilter(type)}
              style={{ textTransform: 'capitalize' }}
            >
              {type === 'all' ? 'All Signals' : type.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Total Signals</div>
          <div className="stat-value">{signals.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Early Pricing</div>
          <div className="stat-value" style={{ color: 'var(--success-color)' }}>
            {signals.filter(s => s.type === 'early_pricing').length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Consensus Changes</div>
          <div className="stat-value" style={{ color: 'var(--primary-color)' }}>
            {signals.filter(s => s.type === 'consensus_change').length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Risk Confirmations</div>
          <div className="stat-value" style={{ color: 'var(--warning-color)' }}>
            {signals.filter(s => s.type === 'risk_confirmation').length}
          </div>
        </div>
      </div>

      {/* Signals List */}
      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
          Loading signals...
        </div>
      ) : filteredSignals.length > 0 ? (
        <div className="card">
          <div className="timeline">
            {filteredSignals.map((signal, idx) => {
              const confidence = getConfidenceLevel(signal.confidence_score)

              return (
                <div key={idx} className="timeline-item">
                  <div style={{ marginLeft: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                      <div style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: signal.type === 'early_pricing' ? 'rgba(34, 197, 94, 0.2)' :
                                   signal.type === 'consensus_change' ? 'rgba(59, 130, 246, 0.2)' :
                                   'rgba(239, 68, 68, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 20
                      }}>
                        {getSignalIcon(signal.type)}
                      </div>

                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <span style={{ fontWeight: 600 }}>
                            {signal.type_display || signal.type?.replace('_', ' ')}
                          </span>
                          <span className={`grade-badge grade-${signal.address_grade?.toLowerCase()}`}>
                            {signal.address_grade}
                          </span>
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {formatTime(signal.detected_at)}
                          </span>
                        </div>

                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>
                          {getSignalDescription(signal)}
                        </div>

                        <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
                          <span style={{ color: 'var(--text-muted)' }}>
                            Address: <span style={{ fontFamily: 'monospace' }}>{formatAddress(signal.address)}</span>
                          </span>
                          <span style={{ color: 'var(--text-muted)' }}>
                            Market: {signal.market_title || signal.market_id?.slice(0, 8)}...
                          </span>
                          <span style={{ color: confidence.color }}>
                            Confidence: {confidence.label} ({(signal.confidence_score * 100).toFixed(0)}%)
                          </span>
                        </div>

                        {signal.raw_data && (
                          <details style={{ marginTop: 8, fontSize: 12 }}>
                            <summary style={{ cursor: 'pointer', color: 'var(--text-muted)' }}>
                              Raw Data
                            </summary>
                            <pre style={{
                              background: 'var(--surface-hover)',
                              padding: 12,
                              borderRadius: 8,
                              marginTop: 8,
                              overflow: 'auto',
                              maxHeight: 200
                            }}>
                              {JSON.stringify(signal.raw_data, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">⚡</div>
            <p>No signals detected yet</p>
            <p style={{ fontSize: 12, marginTop: 8 }}>
              Signals will appear when smart money activity is detected
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default SignalsView
