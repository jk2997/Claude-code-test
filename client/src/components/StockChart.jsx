import {
  ComposedChart, Area, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';

function formatDate(ts, range) {
  const d = new Date(ts);
  if (range === '1D' || range === '1W') {
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  if (range === '1M' || range === '3M') {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

function CustomTooltip({ active, payload, range }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const price = d.close;
  const vol = d.volume;
  return (
    <div className="chart-tooltip">
      <p className="tt-date">{new Date(d.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</p>
      <p className="tt-price">${price?.toFixed(2)}</p>
      {vol != null && (
        <p className="tt-vol">Vol: {(vol / 1_000_000).toFixed(2)}M</p>
      )}
    </div>
  );
}

export default function StockChart({ data, range, basePrice }) {
  if (!data?.length) {
    return <div className="chart-empty">No chart data available</div>;
  }

  const positive = (data[data.length - 1]?.close ?? 0) >= (basePrice ?? data[0]?.close ?? 0);
  const color = positive ? '#00c896' : '#ff4757';
  const gradientId = positive ? 'grad-pos' : 'grad-neg';

  const tickCount = Math.min(5, data.length);
  const step = Math.floor(data.length / (tickCount - 1)) || 1;
  const ticks = data.filter((_, i) => i % step === 0 || i === data.length - 1).map((d) => d.date);

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={220}>
        <ComposedChart data={data} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="grad-pos" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00c896" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#00c896" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="grad-neg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ff4757" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#ff4757" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2740" vertical={false} />
          <XAxis
            dataKey="date"
            ticks={ticks}
            tickFormatter={(v) => formatDate(v, range)}
            tick={{ fill: '#6b7a9d', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={['auto', 'auto']}
            tick={{ fill: '#6b7a9d', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${v}`}
          />
          <Tooltip content={<CustomTooltip range={range} />} />
          {basePrice && (
            <ReferenceLine y={basePrice} stroke="#3a4468" strokeDasharray="4 4" />
          )}
          <Area
            type="monotone"
            dataKey="close"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 4, fill: color, stroke: '#0a0e1a', strokeWidth: 2 }}
            isAnimationActive={true}
            animationDuration={600}
          />
        </ComposedChart>
      </ResponsiveContainer>

      <ResponsiveContainer width="100%" height={56}>
        <ComposedChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2740" vertical={false} />
          <XAxis dataKey="date" hide />
          <YAxis hide />
          <Bar dataKey="volume" fill={color} opacity={0.35} radius={[2, 2, 0, 0]} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
      <p className="vol-label">Volume</p>
    </div>
  );
}
