/**
 * Polymarket Smart Money Agent - API Service
 * API服务层
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

class ApiService {
  constructor() {
    this.baseUrl = API_BASE
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    }

    try {
      const response = await fetch(url, config)
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`)
      }
      return await response.json()
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error)
      throw error
    }
  }

  // Health & Status
  async getHealth() {
    return this.request('/health')
  }

  async getStatus() {
    return this.request('/api/v1/status')
  }

  async getConfig() {
    return this.request('/api/v1/config')
  }

  // Markets
  async getMarkets(params = {}) {
    const query = new URLSearchParams(params).toString()
    return this.request(`/api/v1/markets?${query}`)
  }

  async getMarket(marketId) {
    return this.request(`/api/v1/markets/${marketId}`)
  }

  async getMarketHistory(marketId, interval = '1h', hoursBack = 24) {
    return this.request(`/api/v1/markets/${marketId}/history?interval=${interval}&hours_back=${hoursBack}`)
  }

  async getMarketTrades(marketId, limit = 100, offset = 0) {
    return this.request(`/api/v1/markets/${marketId}/trades?limit=${limit}&offset=${offset}`)
  }

  // Smart Money Addresses
  async getSmartMoneyAddresses(params = {}) {
    const query = new URLSearchParams(params).toString()
    return this.request(`/api/v1/smart-money?${query}`)
  }

  async getAddress(address) {
    return this.request(`/api/v1/addresses/${address}`)
  }

  async getAddressTrades(address, marketId = null, limit = 50, offset = 0) {
    const params = new URLSearchParams({ limit, offset })
    if (marketId) params.append('market_id', marketId)
    return this.request(`/api/v1/addresses/${address}/trades?${params}`)
  }

  async getAddressSignals(address, limit = 20) {
    return this.request(`/api/v1/addresses/${address}/signals?limit=${limit}`)
  }

  // Signals
  async getSignals(params = {}) {
    const query = new URLSearchParams(params).toString()
    return this.request(`/api/v1/signals?${query}`)
  }

  async getSignal(signalId) {
    return this.request(`/api/v1/signals/${signalId}`)
  }

  async analyzeTrade(tradeData) {
    return this.request('/api/v1/signals/analyze', {
      method: 'POST',
      body: JSON.stringify(tradeData)
    })
  }

  // Scoring
  async scoreAddress(winRate, roi, netProfit) {
    return this.request(`/api/v1/score/address?win_rate=${winRate}&roi=${roi}&net_profit=${netProfit}`)
  }

  async scoreBehavior(priceImpact, lifecyclePosition) {
    return this.request(`/api/v1/score/behavior?price_impact=${priceImpact}&lifecycle_position=${lifecyclePosition}`)
  }
}

export const api = new ApiService()

// WebSocket Service
export class WebSocketService {
  constructor() {
    this.baseUrl = API_BASE.replace('http', 'ws')
    this.signalsWs = null
    this.messageHandlers = []
  }

  connectToSignals(onMessage) {
    this.messageHandlers.push(onMessage)
    this.signalsWs = new WebSocket(`${this.baseUrl}/api/v1/ws/signals`)

    this.signalsWs.onopen = () => {
      console.log('Signals WebSocket connected')
    }

    this.signalsWs.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        this.messageHandlers.forEach(handler => handler(data))
      } catch (error) {
        console.error('WebSocket message parse error:', error)
      }
    }

    this.signalsWs.onclose = () => {
      console.log('Signals WebSocket disconnected')
      // Reconnect after delay
      setTimeout(() => this.connectToSignals(onMessage), 5000)
    }

    this.signalsWs.onerror = (error) => {
      console.error('Signals WebSocket error:', error)
    }
  }

  connectToMarket(marketId, onMessage) {
    const ws = new WebSocket(`${this.baseUrl}/api/v1/ws/market/${marketId}`)

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        onMessage(data)
      } catch (error) {
        console.error('WebSocket message parse error:', error)
      }
    }

    return ws
  }

  disconnect() {
    if (this.signalsWs) {
      this.signalsWs.close()
      this.signalsWs = null
    }
    this.messageHandlers = []
  }

  send(message) {
    if (this.signalsWs && this.signalsWs.readyState === WebSocket.OPEN) {
      this.signalsWs.send(JSON.stringify(message))
    }
  }
}

export const wsService = new WebSocketService()
