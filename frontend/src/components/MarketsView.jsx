import React, { useState, useEffect } from 'react'
import { api } from '../services/api'

function MarketsView() {
  const [markets, setMarkets] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    fetchMarkets()
  }, [statusFilter])

  const fetchMarkets = async () => {
    setLoading(true)
    try {
      const params = {}
      if (statusFilter !== 'all') {
        params.status = statusFilter
      }
      params.limit = 100

      const data = await api.getMarkets(params)
      setMarkets(data)
    } catch (error) {
      console.error('Failed to fetch markets:', error)
      setMarkets([])
    } finally {
      setLoading(false)
    }
  }

  const filteredMarkets = markets.filter(market =>
    market.title?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const formatPrice = (price) => {
    return (price * 100).toFixed(1) + '¢'
  }

  const formatVolume = (volume) => {
    if (!volume) return '$0'
    if (volume >= 1000000) return `$${(volume / 1000000).toFixed(1)}M`
    if (volume >= 1000) return `$${(volume / 1000).toFixed(1)}K`
    return `$${volume.toFixed(0)}`
  }

  const getLifecycleBar = (position) => {
    return (
      <div className="progress-bar" style={{ width: 100, marginTop: 4 }}>
        <div
          className="progress-fill"
          style={{
            width: `${Math.min(position * 100, 100)}%`,
            background: position < 0.2 ? 'var(--success-color)' :
                        position > 0.8 ? 'var(--danger-color)' : 'var(--primary-color)'
          }}
        ></div>
      </div>
    )
  }

  return (
    <div className="markets-view fade-in">
      <div className="page-header">
        <h1 className="page-title">Markets</h1>
        <p className="page-description">Browse and analyze Polymarket prediction markets</p>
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
              placeholder="Search markets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="nav" style={{ gap: 4 }}>
            {['all', 'active', 'closed', 'resolved'].map(status => (
              <button
                key={status}
                className={`nav-btn ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
                style={{ textTransform: 'capitalize' }}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Markets List */}
      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
          Loading markets...
        </div>
      ) : filteredMarkets.length > 0 ? (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Market</th>
                  <th>Prices</th>
                  <th>Volume</th>
                  <th>Liquidity</th>
                  <th>Lifecycle</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredMarkets.map(market => (
                  <tr key={market.market_id} className="market-item" style={{ cursor: 'pointer' }}>
                    <td>
                      <div className="market-info">
                        <div className="market-title">{market.title}</div>
                        <div className="market-meta">
                          <span>{market.category}</span>
                          <span>Implied: {(market.implied_probability * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 16 }}>
                        <span className="price price-yes">{formatPrice(market.yes_price)}</span>
                        <span className="price price-no">{formatPrice(market.no_price)}</span>
                      </div>
                    </td>
                    <td>{formatVolume(market.volume_usd)}</td>
                    <td>{formatVolume(market.liquidity)}</td>
                    <td style={{ width: 120 }}>
                      {getLifecycleBar(market.lifecycle_position)}
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {(market.lifecycle_position * 100).toFixed(0)}%
                      </div>
                    </td>
                    <td>
                      <span className={`signal-badge ${
                        market.status === 'active' ? 'signal-early' :
                        market.status === 'resolved' ? 'signal-consensus' :
                        'signal-risk'
                      }`}>
                        {market.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📈</div>
            <p>No markets found</p>
            <p style={{ fontSize: 12, marginTop: 8 }}>
              {searchTerm ? 'Try adjusting your search' : 'Markets will appear when data is available'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default MarketsView
