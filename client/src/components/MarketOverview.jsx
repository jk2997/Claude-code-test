const INDEX_LABELS = {
  '^GSPC': 'S&P 500',
  '^DJI': 'DOW',
  '^IXIC': 'NASDAQ',
  '^VIX': 'VIX',
};

export default function MarketOverview({ indices }) {
  if (!indices?.length) return null;

  return (
    <section className="market-overview">
      <h2 className="section-title">Market Overview</h2>
      <div className="index-scroll">
        {indices.map((idx) => {
          const pos = idx.changePct >= 0;
          return (
            <div key={idx.symbol} className={`index-card ${pos ? 'pos' : 'neg'}`}>
              <span className="index-name">{INDEX_LABELS[idx.symbol] ?? idx.shortName}</span>
              <span className="index-price">
                {idx.price?.toLocaleString('en-US', { maximumFractionDigits: 2 })}
              </span>
              <span className="index-change">
                {pos ? '▲' : '▼'} {Math.abs(idx.changePct ?? 0).toFixed(2)}%
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
