import React from 'react';

/**
 * MetricsOverview Component
 *
 * Shows key platform metrics on the admin dashboard.
 * Requirements: 12.2, 12.3
 */

interface Metrics {
  users: {
    total: number;
    active24h: number;
    newToday: number;
    banned: number;
    suspended: number;
  };
  games: {
    sessions24h: number;
    sessions7d: number;
  };
  economy: {
    coinsDistributed24h: number;
    coinsBurned24h: number;
    netFlow: number;
    inflationRate: number;
  };
  tournaments: {
    active: number;
  };
  aviator?: {
    totalRounds: number;
    averageCrashPoint: number;
    realizedEdgePercent: number;
  };
}

interface MetricsOverviewProps {
  metrics: Metrics;
  loading?: boolean;
}

const StatCard: React.FC<{
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
  icon: string;
}> = ({ label, value, sub, color = 'text-white', icon }) => (
  <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
    <div className="flex items-center justify-between mb-3">
      <span className="text-gray-400 text-sm">{label}</span>
      <span className="text-2xl">{icon}</span>
    </div>
    <div className={`text-2xl font-bold ${color}`}>
      {typeof value === 'number' ? value.toLocaleString('tr-TR') : value}
    </div>
    {sub && <div className="text-xs text-gray-500 mt-1">{sub}</div>}
  </div>
);

export const MetricsOverview: React.FC<MetricsOverviewProps> = ({ metrics, loading }) => {
  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="bg-gray-800 rounded-xl p-5 border border-gray-700 animate-pulse">
            <div className="h-4 bg-gray-700 rounded w-3/4 mb-3" />
            <div className="h-8 bg-gray-700 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  const netFlowColor =
    metrics.economy.netFlow > 0
      ? 'text-red-400'
      : metrics.economy.netFlow < 0
      ? 'text-green-400'
      : 'text-gray-400';

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Toplam Kullanıcı"
        value={metrics.users.total}
        sub={`${metrics.users.newToday} yeni bugün`}
        icon="👥"
      />
      <StatCard
        label="Aktif (24s)"
        value={metrics.users.active24h}
        sub={`${((metrics.users.active24h / Math.max(metrics.users.total, 1)) * 100).toFixed(1)}% aktif oran`}
        color="text-green-400"
        icon="🟢"
      />
      <StatCard
        label="Oyun Oturumu (24s)"
        value={metrics.games.sessions24h}
        sub={`${metrics.games.sessions7d} bu hafta`}
        icon="🎮"
      />
      <StatCard
        label="Aktif Turnuva"
        value={metrics.tournaments.active}
        icon="🏆"
      />
      <StatCard
        label="Dağıtılan Coin (24s)"
        value={metrics.economy.coinsDistributed24h}
        color="text-yellow-400"
        icon="💰"
      />
      <StatCard
        label="Yakılan Coin (24s)"
        value={metrics.economy.coinsBurned24h}
        color="text-orange-400"
        icon="🔥"
      />
      <StatCard
        label="Net Coin Akışı"
        value={metrics.economy.netFlow}
        color={netFlowColor}
        sub={`${metrics.economy.inflationRate.toFixed(1)}% enflasyon`}
        icon="📊"
      />
      <StatCard
        label="Banlı / Askıda"
        value={`${metrics.users.banned} / ${metrics.users.suspended}`}
        color={metrics.users.banned > 0 ? 'text-red-400' : 'text-gray-400'}
        icon="🚫"
      />
      {metrics.aviator && (
        <StatCard
          label="Aviator Ort. Crash"
          value={`${metrics.aviator.averageCrashPoint.toFixed(2)}x`}
          sub={`Rounds: ${metrics.aviator.totalRounds} | Edge: ${metrics.aviator.realizedEdgePercent.toFixed(2)}%`}
          icon="✈️"
        />
      )}
    </div>
  );
};
