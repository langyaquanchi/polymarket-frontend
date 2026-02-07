import React, { useState, useEffect } from 'react'
import { api } from '../services/api'

function SmartMoneyView() {
  const [addresses, setAddresses] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [gradeFilter, setGradeFilter] = useState('all')
  const [selectedAddress, setSelectedAddress] = useState(null)

  useEffect(() => {
    fetchAddresses()
  }, [gradeFilter])

  const fetchAddresses = async () => {
    setLoading(true)
    try {
      const params = { limit: 100 }
      if (gradeFilter !== 'all') {
        params.grade = gradeFilter
      }

      const data = await api.getSmartMoneyAddresses(params)
      setAddresses(data)
    } catch (error) {
      console.error('Failed to fetch addresses:', error)
      setAddresses([])
    } finally {
      setLoading(false)
    }
  }

  const filteredAddresses = addresses.filter(addr =>
    addr.address?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const formatAddress = (addr) => {
    if (!addr) return ''
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  const getScoreColor = (score) => {
    if (score >= 80) return 'var(--success-color)'
    if (score >= 60) return 'var(--primary-color)'
    if (score >= 40) return 'var(--warning-color)'
    return 'var(--text-muted)'
  }

  const getScoreBar = (score) => {
    return (
      <div className="progress-bar" style={{ width: 80, marginTop: 4 }}>
        <div
          className="progress-fill"
          style={{
            width: `${score}%`,
            background: getScoreColor(score)
          }}
        ></div>
      </div>
    )
  }

  return (
    <div className="smart-money-view fade-in">
      <div className="page-header">
        <h1 className="page-title">Smart Money</h1>
        <p className="page-description">Track and analyze high-performing addresses on Polymarket</p>
      </div>

      {/* Filters */}
      <div className="search-container">
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16 }}>
          <div className="search-wrapper" style={{ flex: 1 }}>
            <svg className="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/>
              <path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              type="text"
              className="search-input"
              placeholder="Search address..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="nav" style={{ gap: 4 }}>
            {['all', 'S', 'A', 'B', 'C'].map(grade => (
              <button
                key={grade}
                className={`nav-btn ${gradeFilter === grade ? 'active' : ''}`}
                onClick={() => setGradeFilter(grade)}
                style={{ textTransform: 'capitalize' }}
              >
                {grade === 'all' ? 'All' : `Grade ${grade}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">S Grade</div>
          <div className="stat-value" style={{ color: 'var(--grade-s)' }}>
            {addresses.filter(a => a.grade === 'S').length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">A Grade</div>
          <div className="stat-value" style={{ color: 'var(--grade-a)' }}>
            {addresses.filter(a => a.grade === 'A').length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Win Rate</div>
          <div className="stat-value">
            {addresses.length > 0
              ? `${(addresses.reduce((sum, a) => sum + (a.win_rate || 0), 0) / addresses.length * 100).toFixed(1)}%`
              : '0%'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Volume</div>
          <div className="stat-value">
            ${(addresses.reduce((sum, a) => sum + (a.total_volume_usd || 0), 0) / 1000).toFixed(0)}K
          </div>
        </div>
      </div>

      {/* Addresses Table */}
      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
          Loading smart money addresses...
        </div>
      ) : filteredAddresses.length > 0 ? (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Grade</th>
                  <th>Address</th>
                  <th>Score</th>
                  <th>Win Rate</th>
                  <th>ROI</th>
                  <th>Volume</th>
                  <th>Markets</th>
                  <th>Trades</th>
                </tr>
              </thead>
              <tbody>
                {filteredAddresses.map((addr, idx) => (
                  <tr
                    key={idx}
                    onClick={() => setSelectedAddress(addr)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <div className={`grade-badge grade-${addr.grade?.toLowerCase()}`}>
                        {addr.grade}
                      </div>
                    </td>
                    <td>
                      <span className="address" style={{ fontFamily: 'monospace' }}>
                        {formatAddress(addr.address)}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 600, color: getScoreColor(addr.composite_score) }}>
                          {addr.composite_score?.toFixed(1)}
                        </span>
                        {getScoreBar(addr.composite_score)}
                      </div>
                    </td>
                    <td>
                      <span className={addr.win_rate >= 0.5 ? 'stat-change positive' : 'stat-change negative'}>
                        {(addr.win_rate * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td>
                      <span className={addr.roi >= 0 ? 'stat-change positive' : 'stat-change negative'}>
                        {(addr.roi * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td>${(addr.total_volume_usd / 1000).toFixed(1)}K</td>
                    <td>{addr.markets_traded}</td>
                    <td>{addr.trade_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">🧠</div>
            <p>No smart money addresses found</p>
            <p style={{ fontSize: 12, marginTop: 8 }}>
              Addresses are identified based on trading performance metrics
            </p>
          </div>
        </div>
      )}

      {/* Address Detail Modal */}
      {selectedAddress && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
          onClick={() => setSelectedAddress(null)}
        >
          <div
            className="card"
            style={{ width: '90%', maxWidth: 600, maxHeight: '80vh', overflow: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-header">
              <h2 className="card-title">Address Details</h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedAddress(null)}
              >
                ✕
              </button>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                <div className={`grade-badge grade-${selectedAddress.grade?.toLowerCase()}`} style={{ width: 48, height: 48, fontSize: 20 }}>
                  {selectedAddress.grade}
                </div>
                <div>
                  <div className="address" style={{ fontSize: 16, fontFamily: 'monospace' }}>
                    {selectedAddress.address}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    Composite Score: {selectedAddress.composite_score?.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="stats-grid" style={{ marginBottom: 0 }}>
                <div className="stat-card">
                  <div className="stat-label">Win Rate</div>
                  <div className="stat-value">{(selectedAddress.win_rate * 100).toFixed(1)}%</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">ROI</div>
                  <div className="stat-value" style={{ color: selectedAddress.roi >= 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>
                    {(selectedAddress.roi * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Total Volume</div>
                  <div className="stat-value">${(selectedAddress.total_volume_usd / 1000).toFixed(1)}K</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Markets Traded</div>
                  <div className="stat-value">{selectedAddress.markets_traded}</div>
                </div>
              </div>

              <div style={{ marginTop: 24 }}>
                <button className="btn btn-primary" style={{ width: '100%' }}>
                  View Full History
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SmartMoneyView
