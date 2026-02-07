/**
 * Polymarket Smart Money Agent - Supabase API Service
 * Supabase API服务层 - 直接调用Supabase REST API
 *
 * This service connects directly to Supabase instead of the Python backend.
 * 它直接连接到Supabase而不是Python后端。
 */

// Environment variables (set in .env file)
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://zflszaubdywvyyyvgzti.supabase.co'
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

class SupabaseApiService {
  constructor() {
    this.baseUrl = SUPABASE_URL
    this.anonKey = SUPABASE_ANON_KEY
  }

  /**
   * Make a request to Supabase REST API
   */
  async request(table, options = {}) {
    const {
      method = 'GET',
      params = {},
      body = null,
      select = '*',
      count = false
    } = options

    let url = `${this.baseUrl}/rest/v1/${table}`

    // Build query string
    const queryParts = []
    if (select) queryParts.push(`select=${encodeURIComponent(select)}`)

    // Add filters
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        queryParts.push(`${key}=${encodeURIComponent(value)}`)
      }
    }

    // Add count header if needed
    const headers = {
      'apikey': this.anonKey,
      'Authorization': `Bearer ${this.anonKey}`,
      'Content-Type': 'application/json',
      'Prefer': count ? 'count=exact' : ''
    }

    if (queryParts.length > 0) {
      url += `?${queryParts.join('&')}`
    }

    const config = {
      method,
      headers
    }

    if (body) {
      config.body = JSON.stringify(body)
    }

    try {
      const response = await fetch(url, config)

      if (!response.ok) {
        const error = await response.json().catch(() => ({}))
        throw new Error(error.message || `HTTP ${response.status}`)
      }

      const data = await response.json()

      // Get count from response headers if available
      const countHeader = response.headers.get('content-range')
      let total = null
      if (countHeader) {
        const match = countHeader.match(/\/(\d+)$/)
        if (match) total = parseInt(match[1])
      }

      return { data, count: total }
    } catch (error) {
      console.error(`Supabase API Error [${table}]:`, error)
      throw error
    }
  }

  // ==================== Health & Status ====================

  /**
   * Get system health status
   */
  async getHealth() {
    // Query config table for status
    const { data: config } = await this.request('config', {
      select: 'key,value'
    })

    const configMap = {}
    config?.forEach(item => {
      configMap[item.key] = item.value
    })

    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      components: {
        database: { status: 'healthy' },
        api: { status: 'healthy' }
      },
      config: configMap
    }
  }

  // ==================== Markets ====================

  /**
   * Get list of markets
   */
  async getMarkets(params = {}) {
    const { status, category, limit = 50, offset = 0 } = params

    const filters = {}
    if (status) filters.status = status
    if (category) filters.category = category

    const { data, count } = await this.request('markets', {
      params: filters,
      select: '*',
      count: true
    })

    // Calculate lifecycle position for each market
    const now = new Date()
    const markets = (data || []).map(m => ({
      ...m,
      lifecycle_position: this.calculateLifecyclePosition(m)
    }))

    // Apply pagination
    const paginatedMarkets = markets.slice(offset, offset + limit)

    return {
      data: paginatedMarkets,
      pagination: {
        total: count,
        limit,
        offset,
        has_more: offset + limit < count
      }
    }
  }

  /**
   * Get single market by ID
   */
  async getMarket(marketId) {
    const { data } = await this.request('markets', {
      params: { market_id: `eq.${marketId}` },
      select: '*'
    })

    if (!data || data.length === 0) {
      throw new Error('Market not found')
    }

    return {
      ...data[0],
      lifecycle_position: this.calculateLifecyclePosition(data[0])
    }
  }

  /**
   * Get market price history (from snapshots table)
   */
  async getMarketHistory(marketId, interval = '1h', hoursBack = 24) {
    const { data } = await this.request('snapshots', {
      params: {
        market_id: `eq.${marketId}`,
        order: 'timestamp.desc'
      },
      select: '*'
    })

    return {
      market_id: marketId,
      history: data || [],
      interval
    }
  }

  // ==================== Smart Money Addresses ====================

  /**
   * Get smart money addresses
   */
  async getSmartMoneyAddresses(params = {}) {
    const { grade, min_score, limit = 50, offset = 0 } = params

    let filters = { status: 'eq.active' }
    if (grade) filters.grade = `eq.${grade}`

    const { data, count } = await this.request('addresses', {
      params: filters,
      select: '*',
      count: true
    })

    // Filter by score if needed
    let filtered = data || []
    if (min_score) {
      filtered = filtered.filter(a => a.composite_score >= min_score)
    }

    // Sort by composite score
    filtered.sort((a, b) => b.composite_score - a.composite_score)

    // Apply pagination
    const paginated = filtered.slice(offset, offset + limit)

    return {
      data: paginated,
      pagination: {
        total: count,
        limit,
        offset,
        has_more: offset + limit < filtered.length
      }
    }
  }

  /**
   * Get single address details
   */
  async getAddress(address) {
    const { data } = await this.request('addresses', {
      params: { address: `eq.${address}` },
      select: '*'
    })

    if (!data || data.length === 0) {
      throw new Error('Address not found')
    }

    return data[0]
  }

  /**
   * Get address trades
   */
  async getAddressTrades(address, marketId = null, limit = 50, offset = 0) {
    const params = {
      address: `eq.${address}`,
      order: 'block_timestamp.desc',
      limit
    }

    if (marketId) {
      params.market_id = `eq.${marketId}`
    }

    const { data, count } = await this.request('trades', {
      params,
      select: '*',
      count: true
    })

    return {
      address,
      trades: data || [],
      total_count: count,
      page: Math.floor(offset / limit) + 1,
      page_size: limit
    }
  }

  // ==================== Signals ====================

  /**
   * Get detected signals
   */
  async getSignals(params = {}) {
    const { type, market_id, min_confidence, limit = 50, offset = 0 } = params

    const filters = { is_active: 'eq.true' }
    if (type) filters.signal_type = `eq.${type}`
    if (market_id) filters.market_id = `eq.${market_id}`

    // Join with addresses and markets
    const select = '*,addresses(address,grade,composite_score),markets(market_id,title,category,yes_price,no_price)'

    const { data, count } = await this.request('signals', {
      params: filters,
      select,
      count: true,
      order: 'occurred_at.desc'
    })

    // Format signals
    const formatted = (data || []).map(s => ({
      signal_id: s.signal_id,
      type: s.signal_type,
      type_display: s.signal_type_display,
      address_grade: s.addresses?.grade,
      market_id: s.market_id,
      market_title: s.markets?.title,
      confidence_score: s.confidence_score,
      confidence_level: s.confidence_level,
      description: s.description,
      raw_data: s.raw_data,
      detected_at: s.detected_at,
      occurred_at: s.occurred_at
    }))

    return {
      data: formatted,
      pagination: {
        total: count,
        limit,
        offset,
        has_more: offset + limit < count
      }
    }
  }

  /**
   * Get single signal details
   */
  async getSignal(signalId) {
    const select = '*,addresses(*),markets(*)'
    const { data } = await this.request('signals', {
      params: { signal_id: `eq.${signalId}` },
      select
    })

    if (!data || data.length === 0) {
      throw new Error('Signal not found')
    }

    return data[0]
  }

  // ==================== Edge Functions ====================

  /**
   * Call Edge Function
   */
  async callFunction(functionName, body = {}) {
    const url = `${this.baseUrl}/functions/v1/${functionName}`

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.anonKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || `HTTP ${response.status}`)
    }

    return response.json()
  }

  /**
   * Analyze a trade (calls Edge Function)
   */
  async analyzeTrade(tradeData) {
    return this.callFunction('analyze-trade', { trade: tradeData })
  }

  /**
   * Sync market data (calls Edge Function)
   */
  async syncMarkets(limit = 50, status = 'active') {
    return this.callFunction('sync-market-data', { limit, status })
  }

  // ==================== Scoring (Client-side) ====================

  /**
   * Calculate address composite score
   */
  calculateAddressRating(winRate, roi, netProfit) {
    const WIN_RATE_WEIGHT = 0.8
    const ROI_WEIGHT = 0.2

    // Calculate scores (0-100)
    const winRateScore = Math.min(100, winRate * 100)
    const roiScore = Math.max(-100, Math.min(100, roi * 100))

    // Composite score
    const compositeScore = winRateScore * WIN_RATE_WEIGHT + roiScore * ROI_WEIGHT

    // Determine grade
    let grade = 'C'
    if (compositeScore >= 70) grade = 'S'
    else if (compositeScore >= 40) grade = 'A'
    else if (compositeScore >= 20) grade = 'B'

    return {
      composite_score: Math.round(compositeScore * 100) / 100,
      grade,
      win_rate_score: Math.round(winRateScore * 100) / 100,
      roi_score: Math.round(roiScore * 100) / 100
    }
  }

  /**
   * Calculate behavior confidence score
   */
  calculateBehaviorConfidence(priceImpact, lifecyclePosition) {
    const PRICE_IMPACT_WEIGHT = 0.5
    const ENTRY_TIMING_WEIGHT = 0.5

    // Price impact score (higher is better)
    const impactScore = Math.min(1, priceImpact * 2)

    // Entry timing score (earlier is better for early pricing)
    const entryScore = 1 - lifecyclePosition

    const confidence = impactScore * PRICE_IMPACT_WEIGHT + entryScore * ENTRY_TIMING_WEIGHT

    let level = 'Low'
    if (confidence >= 0.8) level = 'High'
    else if (confidence >= 0.5) level = 'Medium'

    return {
      confidence_score: Math.round(confidence * 100) / 100,
      confidence_level: level
    }
  }

  // ==================== Utility ====================

  /**
   * Calculate lifecycle position (0-1)
   */
  calculateLifecyclePosition(market) {
    if (!market.created_at) return 0

    const created = new Date(market.created_at).getTime()
    const end = market.end_date ? new Date(market.end_date).getTime() : null
    const now = Date.now()

    if (end && end <= now) return 1.0

    if (!end) return 0.1 // No end date, assume early

    const totalDuration = end - created
    const elapsed = now - created

    return Math.min(1.0, elapsed / totalDuration)
  }

  /**
   * Format address for display
   */
  formatAddress(address) {
    if (!address) return ''
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  /**
   * Format price for display
   */
  formatPrice(price) {
    if (!price) return '-'
    return `${(price * 100).toFixed(1)}¢`
  }

  /**
   * Format volume for display
   */
  formatVolume(volume) {
    if (!volume) return '$0'
    if (volume >= 1000000) return `$${(volume / 1000000).toFixed(1)}M`
    if (volume >= 1000) return `$${(volume / 1000).toFixed(1)}K`
    return `$${volume.toFixed(0)}`
  }

  /**
   * Format time ago
   */
  formatTimeAgo(timestamp) {
    if (!timestamp) return '-'

    const now = Date.now()
    const time = new Date(timestamp).getTime()
    const diff = now - time

    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return new Date(time).toLocaleDateString()
  }
}

export const api = new SupabaseApiService()
export default api
