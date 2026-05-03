import { useState, useEffect, useRef } from 'react';
import { searchStocks } from '../services/api';

export default function Header() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!query.trim()) { setResults([]); setOpen(false); return; }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await searchStocks(query);
        setResults(data);
        setOpen(data.length > 0);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const handleSelect = (symbol) => {
    setQuery('');
    setOpen(false);
    window.dispatchEvent(new CustomEvent('selectStock', { detail: symbol }));
  };

  return (
    <header className="header">
      <div className="header-top">
        <div className="logo">
          <span className="logo-icon">📈</span>
          <span className="logo-text">StockPulse</span>
        </div>
        <div className="market-status">
          <span className="status-dot" />
          <span className="status-label">Live</span>
        </div>
      </div>
      <div className="search-wrap">
        <span className="search-icon">🔍</span>
        <input
          ref={inputRef}
          className="search-input"
          type="text"
          placeholder="Search stocks, ETFs…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
        />
        {searching && <span className="search-spinner" />}
        {query && (
          <button className="search-clear" onClick={() => { setQuery(''); setOpen(false); }}>✕</button>
        )}
        {open && (
          <ul className="search-dropdown">
            {results.map((r) => (
              <li key={r.symbol} className="search-item" onClick={() => handleSelect(r.symbol)}>
                <span className="search-symbol">{r.symbol}</span>
                <span className="search-name">{r.name}</span>
                <span className="search-type">{r.type}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </header>
  );
}
