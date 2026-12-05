'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CategoryTotal, MonthlyTrendPoint } from '@/lib/detect/analytics';
import { formatINR } from '@/lib/format';

interface CategoryChartProps {
  data: CategoryTotal[];
}

export function CategoryBreakdownChart({ data }: CategoryChartProps) {
  const nonZero = data.filter((d) => d.monthlyTotal > 0);
  if (nonZero.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-ink-muted">
        No categorized recurring payments yet.
      </p>
    );
  }

  return (
    <div className="h-64 w-full" aria-label="Monthly spending by category chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={nonZero}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(v: number) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
            tick={{ fontSize: 11, fill: '#475569' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={132}
            tick={{ fontSize: 11, fill: '#0F172A' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value: number) => [formatINR(value), 'Monthly equivalent']}
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #CBD5E1',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="monthlyTotal" radius={[0, 6, 6, 0]} maxBarSize={24}>
            {nonZero.map((entry, idx) => (
              <Cell
                key={entry.category}
                fill={idx === 0 ? '#0D6E6E' : idx === 1 ? '#148585' : '#3B9E9E'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface TrendChartProps {
  data: MonthlyTrendPoint[];
}

export function ThreeMonthTrendChart({ data }: TrendChartProps) {
  if (data.every((d) => d.total === 0)) {
    return (
      <p className="py-8 text-center text-sm text-ink-muted">
        Import at least 2 months of messages to see your monthly trend.
      </p>
    );
  }

  return (
    <div className="h-56 w-full" aria-label="3-month auto-debit spending trend chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 600 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v: number) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
            tick={{ fontSize: 11, fill: '#475569' }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip
            formatter={(value: number) => [formatINR(value), 'Total auto-debits']}
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #CBD5E1',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="total" radius={[8, 8, 0, 0]} maxBarSize={44}>
            {data.map((entry, idx) => (
              <Cell
                key={entry.yearMonth}
                fill={idx === data.length - 1 ? '#0D6E6E' : '#94A3B8'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
