const express = require('express');
const axios = require('axios');
const cors = require('cors');
const Parser = require('rss-parser');

const app = express();
const rssParser = new Parser({ timeout: 10000 });

app.use(cors());
app.use(express.json());

const cache = new Map();
const TTL = { quotes: 30_000, history: 300_000, news: 180_000 };

function fromCache(key) {
  const entry = cache.get(key);
  if (!entry || Date.now() - entry.ts > entry.ttl) { cache.delete(key); return null; }
  return entry.data;
}
function toCache(key, data, ttl) { cache.set(key, { data, ts: Date.now(), ttl }); }

const YF_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'application/json',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'Origin': 'https://finance.yahoo.com',
  'Referer': 'https://finance.yahoo.com/',
};

const DEFAULT_SYMBOLS = [
  'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA',
  'TSLA', 'META', 'JPM', 'V', 'JNJ',
  'WMT', 'XOM', 'UNH', 'LLY', 'NFLX',
];
const INDEX_SYMBOLS = ['^GSPC', '^DJI', '^IXIC', '^VIX'];

async function yfFetch(url, params) {
  return axios.get(url, { params, headers: YF_HEADERS, timeout: 12000 });
}

// GET /api/indices — market indices (S&P 500, DOW, NASDAQ, VIX)
app.get('/api/indices', async (req, res) => {
  const key = 'indices';
  const cached = fromCache(key);
  if (cached) return res.json(cached);

  try {
    const { data } = await yfFetch('https://query1.finance.yahoo.com/v7/finance/quote', {
      symbols: INDEX_SYMBOLS.join(','),
      lang: 'en-US',
      region: 'US',
    });
    const raw = data?.quoteResponse?.result ?? [];
    const indices = raw.map((q) => ({
      symbol: q.symbol,
      shortName: q.shortName,
      price: q.regularMarketPrice,
      change: q.regularMarketChange,
      changePct: q.regularMarketChangePercent,
    }));
    toCache(key, indices, TTL.quotes);
    res.json(indices);
  } catch (err) {
    console.error('[indices]', err.message);
    res.status(502).json({ error: 'Failed to fetch indices' });
  }
});

// GET /api/stocks?symbols=AAPL,MSFT,...
app.get('/api/stocks', async (req, res) => {
  const symbols = req.query.symbols
    ? req.query.symbols.split(',').map((s) => s.trim().toUpperCase())
    : DEFAULT_SYMBOLS;
  const key = `quotes_${symbols.join(',')}`;
  const cached = fromCache(key);
  if (cached) return res.json(cached);

  try {
    const { data } = await yfFetch('https://query1.finance.yahoo.com/v7/finance/quote', {
      symbols: symbols.join(','),
      lang: 'en-US',
      region: 'US',
    });
    const quotes = data?.quoteResponse?.result ?? [];
    toCache(key, quotes, TTL.quotes);
    res.json(quotes);
  } catch (err) {
    console.error('[stocks]', err.message);
    res.status(502).json({ error: 'Failed to fetch stock quotes' });
  }
});

// GET /api/stock/:symbol/history?range=1mo&interval=1d
app.get('/api/stock/:symbol/history', async (req, res) => {
  const { symbol } = req.params;
  const { range = '1mo', interval = '1d' } = req.query;
  const key = `hist_${symbol}_${range}_${interval}`;
  const cached = fromCache(key);
  if (cached) return res.json(cached);

  try {
    const { data } = await yfFetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}`,
      { range, interval, includePrePost: false, events: 'div,splits' }
    );
    const result = data?.chart?.result?.[0];
    if (!result) throw new Error('No chart data returned');

    const { timestamp, indicators } = result;
    const q = indicators.quote[0];
    const adjClose = indicators.adjclose?.[0]?.adjclose ?? q.close;

    const history = timestamp
      .map((ts, i) => ({
        date: ts * 1000,
        open: q.open[i] != null ? +q.open[i].toFixed(2) : null,
        high: q.high[i] != null ? +q.high[i].toFixed(2) : null,
        low: q.low[i] != null ? +q.low[i].toFixed(2) : null,
        close: (adjClose[i] ?? q.close[i]) != null ? +((adjClose[i] ?? q.close[i]).toFixed(2)) : null,
        volume: q.volume[i] ?? null,
      }))
      .filter((d) => d.close != null);

    toCache(key, history, TTL.history);
    res.json(history);
  } catch (err) {
    console.error('[history]', err.message);
    res.status(502).json({ error: 'Failed to fetch price history' });
  }
});

// GET /api/news?symbol=AAPL
app.get('/api/news', async (req, res) => {
  const { symbol } = req.query;
  const key = `news_${symbol ?? 'general'}`;
  const cached = fromCache(key);
  if (cached) return res.json(cached);

  const feeds = symbol
    ? [
        `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${symbol}&region=US&lang=en-US`,
      ]
    : [
        'https://feeds.finance.yahoo.com/rss/2.0/headline?region=US&lang=en-US',
        'https://www.marketwatch.com/rss/topstories',
      ];

  try {
    const results = await Promise.allSettled(feeds.map((url) => rssParser.parseURL(url)));
    const items = [];
    for (const r of results) {
      if (r.status === 'fulfilled') {
        for (const item of r.value.items.slice(0, 15)) {
          items.push({
            title: item.title ?? '',
            link: item.link ?? '',
            pubDate: item.pubDate ? new Date(item.pubDate).toISOString() : null,
            source: item.creator || r.value.title || 'Finance News',
            summary: (item.contentSnippet || item.summary || '').slice(0, 200),
          });
        }
      }
    }
    items.sort((a, b) => new Date(b.pubDate ?? 0) - new Date(a.pubDate ?? 0));
    const news = items.slice(0, 25);
    toCache(key, news, TTL.news);
    res.json(news);
  } catch (err) {
    console.error('[news]', err.message);
    res.json([]);
  }
});

// GET /api/search?q=apple
app.get('/api/search', async (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 1) return res.json([]);

  try {
    const { data } = await yfFetch(
      'https://query1.finance.yahoo.com/v1/finance/search',
      { q, lang: 'en-US', region: 'US', quotesCount: 10, newsCount: 0 }
    );
    const results = (data?.quotes ?? [])
      .filter((r) => r.quoteType === 'EQUITY' || r.quoteType === 'ETF' || r.quoteType === 'INDEX')
      .slice(0, 8)
      .map((r) => ({ symbol: r.symbol, name: r.longname || r.shortname, type: r.quoteType }));
    res.json(results);
  } catch (err) {
    console.error('[search]', err.message);
    res.json([]);
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Stock server running on http://localhost:${PORT}`));
