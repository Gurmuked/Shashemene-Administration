import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function CategoryBarChart({ data = [] }) {
  if (!Array.isArray(data) || data.length === 0) {
    return <p className="text-sm text-slate-500">No category metrics available yet.</p>;
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={220}>
        <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#475569' }}
            interval={0}
            angle={-15}
            textAnchor="end"
            height={45}
          />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
          <Tooltip />
          <Bar dataKey="count" name="Complaints" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function KebeleComparisonChart({ data = [] }) {
  if (!Array.isArray(data) || data.length === 0) {
    return <p className="text-sm text-slate-500">No Kebele comparison data available.</p>;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={260} minHeight={240}>
        <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="open" name="Open" fill="#d97706" radius={[3, 3, 0, 0]} />
          <Bar dataKey="escalated" name="Escalated" fill="#dc2626" radius={[3, 3, 0, 0]} />
          <Bar dataKey="resolved" name="Resolved" fill="#16a34a" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendBarChart({ data = [] }) {
  if (!Array.isArray(data) || data.length === 0) {
    return <p className="text-sm text-slate-500">No trend data for selected period.</p>;
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={220}>
        <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#475569' }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="submitted" name="Submitted" fill="#1d4ed8" radius={[3, 3, 0, 0]} />
          <Bar dataKey="resolved" name="Resolved" fill="#16a34a" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
