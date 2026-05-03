import { useMemo } from 'react';
import { LineChart, Line, ResponsiveContainer } from 'recharts';

function MiniChart({ data, positive }) {
  if (!data?.length) return <div className="mini-chart-empty" />;
  return (
    <ResponsiveContainer width={64} height={32}>
      <LineChart data={data}>
        <Line
          type="monotone"
          dataKey="v"
          dot={false}
          stroke={positive ? '#00c896' : '#ff4757'}
          strokeWidth={1.5}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function StockRow({ stock, onSelect, rank }) {
  const pos = (stock.regularMarketChangePercent ?? 0) >= 0;
  const changePct = stock.regularMarketChangePercent ?? 0;
  const change = stock.regularMarketChange ?? 0;
  const price = stock.regularMarketPrice ?? 0;

  const sparkData = useMemo(() => {
    if (!stock.regularMarketDayRange) return [];
    const open = stock.regularMarketOpen ?? price;
    const pts = [open, price];
    return pts.map((v) => ({ v }));
  }, [stock, price]);

  const initials = (stock.symbol ?? '??').slice(0, 2);

  return (
    <li className="stock-row" onClick={() => onSelect(stock.symbol)}>
      <span className="stock-rank">{rank}</span>
      <div className="stock-avatar">{initials}</div>
      <div className="stock-info">
        <span className="stock-symbol">{stock.symbol}</span>
        <span className="stock-name">{stock.shortName ?? stock.longName ?? ''}</span>
      </div>
      <div className="stock-chart-col">
        <MiniChart data={sparkData} positive={pos} />
      </div>
      <div className="stock-price-col">
        <span className="stock-price">
          ${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span className={`stock-change ${pos ? 'pos' : 'neg'}`}>
          {pos ? '+' : ''}{changePct.toFixed(2)}%
        </span>
      </div>
    </li>
  );
}

export default function StockList({ stocks, onSelect }) {
  if (!stocks?.length) return null;

  const sorted = [...stocks].sort(
    (a, b) => Math.abs(b.regularMarketChangePercent ?? 0) - Math.abs(a.regularMarketChangePercent ?? 0)
  );

  return (
    <section className="stock-list-section">
      <div className="stock-list-header">
        <h2 className="section-title">Stocks</h2>
        <span className="stock-count">{stocks.length} assets</span>
      </div>
      <ul className="stock-list">
        {sorted.map((s, i) => (
          <StockRow key={s.symbol} stock={s} onSelect={onSelect} rank={i + 1} />
        ))}
      </ul>
    </section>
  );
}
