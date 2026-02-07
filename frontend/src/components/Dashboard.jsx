import React, { useState, useEffect } from 'react'
import { api } from '../services/api'

function Dashboard() {
  const [stats, setStats] = useState({
    activeMarkets: 0,
    smartMoneyCount: 0,
    signalsToday: 0,
    totalVolume: 0
  })
  const [recentSignals, setRecentSignals] = useState([])
  const [topAddresses, setTopAddresses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [status, markets, smartMoney, signals] = await Promise.all([
        api.getStatus(),
        api.getMarkets({ status: 'active', limit: 10 }),
        api.getSmartMoneyAddresses({ grade: 'S', limit: 10 }),
        api.getSignals({ limit: 10 })
      ])

      setStats({
        activeMarkets: markets.length || 0,
        smartMoneyCount: smartMoney.length || 0,
        signalsToday: signals.length || 0,
        totalVolume: 0 // Would calculate from actual data
      })

      setRecentSignals(signals.slice(0, 5))
      setTopAddresses(smartMoney.slice(0, 5))
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
      // Set empty data for demo
      setStats({
        activeMarkets: 0,
        smartMoneyCount: 0,
        signalsToday: 0,
        totalVolume: 0
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading dashboard...
      </div>
    )
  }

  return (
    <div className="dashboard fade-in">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Real-time overview of smart money activity on Polymarket</p>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Active Markets</div>
          <div className="stat-value">{stats.activeMarkets}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Smart Money Addresses</div>
          <div className="stat-value">{stats.smartMoneyCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Signals Today</div>
          <div className="stat-value">{stats.signalsToday}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Est. Volume (24h)</div>
          <div className="stat-value">${(stats.totalVolume / 1000).toFixed(0)}K</div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid-2">
        {/* Recent Signals */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Signals</h2>
            <button className="btn btn-secondary btn-sm">View All</button>
          </div>
          <div className="card-body">
            {recentSignals.length > 0 ? (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Address</th>
                      <th>Confidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentSignals.map((signal, idx) => (
                      <tr key={idx}>
                        <td>
                          <span className={`signal-badge signal-${signal.type?.replace('_', '-')}`}>
                            {signal.type_display || signal.type}
                          </span>
                        </td>
                        <td>
                          <span className="address">
                            {signal.address?.slice(0, 6)}...{signal.address?.slice(-4)}
                          </span>
                        </td>
                        <td>
                          <div className="confidence-meter">
                            <div className="confidence-bar">
                              {[...Array(5)].map((_, i) => (
                                <div
                                  key={i}
                                  className={`confidence-segment ${i < Math.floor((signal.confidence_score || 0) / 20) ? 'active' : ''}`}
                                ></div>
                              ))}
                            </div>
                            <span style={{ marginLeft: 8, fontSize: 12 }}>
                              {(signal.confidence_score || 0).toFixed(1)}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">⚡</div>
                <p>No signals detected yet</p>
                <p style={{ fontSize: 12, marginTop: 8 }}>
                  Signals will appear when smart money activity is detected
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Top Smart Money */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Top Smart Money</h2>
            <button className="btn btn-secondary btn-sm">View All</button>
          </div>
          <div className="card-body">
            {topAddresses.length > 0 ? (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Grade</th>
                      <th>Win Rate</th>
                      <th>ROI</th>
                      <th>Volume</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topAddresses.map((addr, idx) => (
                      <tr key={idx}>
                        <td>
                          <div className="grade-badge grade-{addr.grade?.toLowerCase()}">
                            {addr.grade}
                          </div>
                        </td>
                        <td>{(addr.win_rate * 100).toFixed(1)}%</td>
                        <td className={addr.roi >= 0 ? 'stat-change positive' : 'stat-change negative'}>
                          {(addr.roi * 100).toFixed(1)}%
                        </td>
                        <td>${(addr.total_volume_usd / 1000).toFixed(1)}K</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">🧠</div>
                <p>No smart money addresses tracked yet</p>
                <p style={{ fontSize: 12, marginTop: 8 }}>
                  Addresses will be identified based on trading performance
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
