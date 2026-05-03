import axios from 'axios';

const BASE = '/api';

export const fetchIndices = () =>
  axios.get(`${BASE}/indices`).then((r) => r.data);

export const fetchStocks = (symbols) =>
  axios
    .get(`${BASE}/stocks`, symbols ? { params: { symbols: symbols.join(',') } } : {})
    .then((r) => r.data);

export const fetchHistory = (symbol, range, interval) =>
  axios
    .get(`${BASE}/stock/${symbol}/history`, { params: { range, interval } })
    .then((r) => r.data);

export const fetchNews = (symbol) =>
  axios
    .get(`${BASE}/news`, symbol ? { params: { symbol } } : {})
    .then((r) => r.data);

export const searchStocks = (q) =>
  axios.get(`${BASE}/search`, { params: { q } }).then((r) => r.data);

export const RANGE_CONFIG = {
  '1D': { range: '1d', interval: '5m' },
  '1W': { range: '5d', interval: '30m' },
  '1M': { range: '1mo', interval: '1d' },
  '3M': { range: '3mo', interval: '1d' },
  '1Y': { range: '1y', interval: '1wk' },
};
