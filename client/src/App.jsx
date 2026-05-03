import { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import MarketOverview from './components/MarketOverview';
import StockList from './components/StockList';
import StockDetail from './components/StockDetail';
import NewsSection from './components/NewsSection';
import { fetchStocks, fetchIndices } from './services/api';

const TABS = ['Markets', 'News'];

export default function App() {
  const [activeTab, setActiveTab] = useState('Markets');
  const [selectedStock, setSelectedStock] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [indices, setIndices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadMarketData = useCallback(async () => {
    try {
      setError(null);
      const [stockData, indexData] = await Promise.all([fetchStocks(), fetchIndices()]);
      setStocks(stockData);
      setIndices(indexData);
      setLastUpdated(new Date());
    } catch (err) {
      setError('Unable to load market data. Check that the server is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMarketData();
    const interval = setInterval(loadMarketData, 30_000);
    return () => clearInterval(interval);
  }, [loadMarketData]);

  useEffect(() => {
    const handler = (e) => handleSelectStock(e.detail);
    window.addEventListener('selectStock', handler);
    return () => window.removeEventListener('selectStock', handler);
  }, []);

  const handleSelectStock = (symbol) => {
    setSelectedStock(symbol);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => setSelectedStock(null);

  return (
    <div className="app">
      {selectedStock ? (
        <StockDetail symbol={selectedStock} onBack={handleBack} />
      ) : (
        <>
          <Header />
          <main className="main-content">
            {loading ? (
              <LoadingSkeleton />
            ) : error ? (
              <ErrorState message={error} onRetry={loadMarketData} />
            ) : (
              <>
                <MarketOverview indices={indices} />
                <div className="tab-bar">
                  {TABS.map((tab) => (
                    <button
                      key={tab}
                      className={`tab-btn${activeTab === tab ? ' active' : ''}`}
                      onClick={() => setActiveTab(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
                {activeTab === 'Markets' ? (
                  <>
                    {lastUpdated && (
                      <p className="last-updated">
                        Updated {lastUpdated.toLocaleTimeString()}
                      </p>
                    )}
                    <StockList stocks={stocks} onSelect={handleSelectStock} />
                  </>
                ) : (
                  <NewsSection />
                )}
              </>
            )}
          </main>
        </>
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="skeleton-wrap">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="skeleton-card shimmer" />
      ))}
      {[...Array(8)].map((_, i) => (
        <div key={i} className="skeleton-row shimmer" />
      ))}
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="error-state">
      <div className="error-icon">⚠</div>
      <p className="error-msg">{message}</p>
      <button className="btn-retry" onClick={onRetry}>Retry</button>
    </div>
  );
}
