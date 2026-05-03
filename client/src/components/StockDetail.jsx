import { useState, useEffect, useCallback } from 'react';
import StockChart from './StockChart';
import NewsSection from './NewsSection';
import { fetchStocks, fetchHistory, RANGE_CONFIG } from '../services/api';

const RANGES = Object.keys(RANGE_CONFIG);

function StatCard({ label, value }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value ?? '—'}</span>
    </div>
  );
}

function fmt(n, opts = {}) {
  if (n == null) return '—';
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2, ...opts });
}

function fmtBig(n) {
  if (n == null) return '—';
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  return `$${n.toLocaleString()}`;
}

export default function StockDetail({ symbol, onBack }) {
  const [quote, setQuote] = useState(null);
  const [history, setHistory] = useState([]);
  const [range, setRange] = useState('1M');
  const [loading, setLoading] = useState(true);
  const [histLoading, setHistLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      if (e.detail && e.detail !== symbol) onBack();
    };
    window.addEventListener('selectStock', handler);
    return () => window.removeEventListener('selectStock', handler);
  }, [symbol, onBack]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchStocks([symbol])
      .then((data) => { if (!cancelled) setQuote(data[0] ?? null); })
      .catch(() => { if (!cancelled) setError('Failed to load quote'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [symbol]);

  const loadHistory = useCallback(async () => {
    setHistLoading(true);
    try {
      const { range: r, interval: i } = RANGE_CONFIG[range];
      const data = await fetchHistory(symbol, r, i);
      setHistory(data);
    } catch {
      setHistory([]);
    } finally {
      setHistLoading(false);
    }
  }, [symbol, range]);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const pos = (quote?.regularMarketChangePercent ?? 0) >= 0;
  const changePct = quote?.regularMarketChangePercent ?? 0;
  const change = quote?.regularMarketChange ?? 0;

  return (
    <div className="detail-view">
      <div className="detail-header">
        <button className="back-btn" onClick={onBack}>‹ Back</button>
        <div className="detail-title">
          <h1 className="detail-symbol">{symbol}</h1>
          {quote && <p className="detail-name">{quote.longName ?? quote.shortName ?? ''}</p>}
        </div>
        <div className="detail-exchange">
          {quote?.fullExchangeName && <span className="exchange-badge">{quote.fullExchangeName}</span>}
        </div>
      </div>

      {loading ? (
        <div className="detail-skeleton">
          <div className="skeleton-price shimmer" />
          <div className="skeleton-chart shimmer" />
        </div>
      ) : error ? (
        <div className="error-state">
          <p className="error-msg">{error}</p>
          <button className="btn-retry" onClick={() => window.location.reload()}>Retry</button>
        </div>
      ) : quote ? (
        <>
          <div className="price-section">
            <span className="current-price">
              ${fmt(quote.regularMarketPrice)}
            </span>
            <span className={`price-change ${pos ? 'pos' : 'neg'}`}>
              {pos ? '+' : ''}{fmt(change)} ({pos ? '+' : ''}{changePct.toFixed(2)}%)
            </span>
            <span className="market-state">{quote.marketState ?? ''}</span>
          </div>

          <div className="range-selector">
            {RANGES.map((r) => (
              <button
                key={r}
                className={`range-btn${range === r ? ' active' : ''}`}
                onClick={() => setRange(r)}
              >
                {r}
              </button>
            ))}
          </div>

          {histLoading ? (
            <div className="skeleton-chart shimmer" style={{ margin: '0 16px' }} />
          ) : (
            <StockChart
              data={history}
              range={range}
              basePrice={quote.regularMarketPreviousClose}
            />
          )}

          <div className="stats-grid">
            <StatCard label="Open" value={`$${fmt(quote.regularMarketOpen)}`} />
            <StatCard label="Prev Close" value={`$${fmt(quote.regularMarketPreviousClose)}`} />
            <StatCard label="Day High" value={`$${fmt(quote.regularMarketDayHigh)}`} />
            <StatCard label="Day Low" value={`$${fmt(quote.regularMarketDayLow)}`} />
            <StatCard label="52W High" value={`$${fmt(quote.fiftyTwoWeekHigh)}`} />
            <StatCard label="52W Low" value={`$${fmt(quote.fiftyTwoWeekLow)}`} />
            <StatCard label="Market Cap" value={fmtBig(quote.marketCap)} />
            <StatCard label="Volume" value={quote.regularMarketVolume?.toLocaleString() ?? '—'} />
            <StatCard label="Avg Volume" value={quote.averageDailyVolume3Month?.toLocaleString() ?? '—'} />
            <StatCard label="P/E Ratio" value={quote.trailingPE?.toFixed(2) ?? '—'} />
            <StatCard label="EPS (TTM)" value={quote.epsTrailingTwelveMonths?.toFixed(2) ?? '—'} />
            <StatCard label="Dividend" value={quote.trailingAnnualDividendRate ? `$${quote.trailingAnnualDividendRate.toFixed(2)}` : '—'} />
          </div>

          <div className="detail-news">
            <h2 className="section-title" style={{ padding: '0 16px' }}>News</h2>
            <NewsSection symbol={symbol} compact />
          </div>
        </>
      ) : (
        <div className="error-state"><p className="error-msg">Symbol not found.</p></div>
      )}
    </div>
  );
}
