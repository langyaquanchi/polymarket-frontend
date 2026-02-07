import React, { useState, useEffect } from 'react'
import Header from './components/Header'
import Dashboard from './components/Dashboard'
import MarketsView from './components/MarketsView'
import SmartMoneyView from './components/SmartMoneyView'
import SignalsView from './components/SignalsView'
import { api } from './services/supabase'

function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [systemStatus, setSystemStatus] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSystemStatus()
  }, [])

  const fetchSystemStatus = async () => {
    try {
      const status = await ApiService.getHealth()
      setSystemStatus(status)
    } catch (error) {
      console.error('Failed to fetch system status:', error)
      setSystemStatus({
        status: 'offline',
        components: {}
      })
    } finally {
      setLoading(false)
    }
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />
      case 'markets':
        return <MarketsView />
      case 'smart-money':
        return <SmartMoneyView />
      case 'signals':
        return <SignalsView />
      default:
        return <Dashboard />
    }
  }

  return (
    <div className="app">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        systemStatus={systemStatus}
        loading={loading}
      />
      <main className="main">
        <div className="container">
          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
              Loading...
            </div>
          ) : (
            renderContent()
          )}
        </div>
      </main>
    </div>
  )
}

export default App
