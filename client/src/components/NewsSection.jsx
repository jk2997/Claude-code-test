import { useState, useEffect } from 'react';
import { fetchNews } from '../services/api';

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function NewsItem({ item }) {
  return (
    <a className="news-item" href={item.link} target="_blank" rel="noopener noreferrer">
      <div className="news-content">
        <p className="news-title">{item.title}</p>
        {item.summary && <p className="news-summary">{item.summary}</p>}
        <div className="news-meta">
          <span className="news-source">{item.source}</span>
          <span className="news-time">{timeAgo(item.pubDate)}</span>
        </div>
      </div>
      <span className="news-arrow">›</span>
    </a>
  );
}

export default function NewsSection({ symbol, compact }) {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchNews(symbol)
      .then((data) => { if (!cancelled) setNews(data); })
      .catch(() => { if (!cancelled) setNews([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [symbol]);

  if (loading) {
    return (
      <div className="news-section">
        {[...Array(compact ? 3 : 6)].map((_, i) => (
          <div key={i} className="news-skeleton shimmer" />
        ))}
      </div>
    );
  }

  if (!news.length) {
    return (
      <div className="news-empty">
        <p>No news available.</p>
      </div>
    );
  }

  const items = compact ? news.slice(0, 5) : news;

  return (
    <div className="news-section">
      {!compact && <h2 className="section-title" style={{ padding: '16px 16px 8px' }}>Latest News</h2>}
      {items.map((item, i) => (
        <NewsItem key={i} item={item} />
      ))}
    </div>
  );
}
