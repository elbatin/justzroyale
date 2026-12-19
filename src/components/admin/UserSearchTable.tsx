import React, { useState } from 'react';

/**
 * UserSearchTable Component
 *
 * Admin user list with search, filter, and quick actions.
 * Requirements: 12.6, 12.7
 */

interface UserRow {
  _id: string;
  username: string;
  email: string;
  displayName: string;
  role: string;
  status: string;
  coins: number;
  level: number;
  totalGamesPlayed: number;
  lastSeenAt: number;
  _creationTime: number;
}

interface UserSearchTableProps {
  users: UserRow[];
  loading?: boolean;
  onSelectUser: (userId: string) => void;
}

const ROLE_COLORS: Record<string, string> = {
  super_admin: 'bg-red-500/20 text-red-300 border-red-500/30',
  admin: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  moderator: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  vip: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  user: 'bg-gray-500/20 text-gray-400 border-gray-600/30',
};

const STATUS_COLORS: Record<string, string> = {
  active: 'text-green-400',
  suspended: 'text-yellow-400',
  banned: 'text-red-400',
};

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const d = Math.floor(diff / 86400000);
  const h = Math.floor(diff / 3600000);
  const m = Math.floor(diff / 60000);
  if (d > 0) return `${d}g`;
  if (h > 0) return `${h}s`;
  if (m > 0) return `${m}d`;
  return 'Az önce';
}

export const UserSearchTable: React.FC<UserSearchTableProps> = ({
  users,
  loading,
  onSelectUser,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.displayName.toLowerCase().includes(q);
    const matchRole = !roleFilter || u.role === roleFilter;
    const matchStatus = !statusFilter || u.status === statusFilter;
    return matchSearch && matchRole && matchStatus;
  });

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Kullanıcı ara (ad, email)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-48 bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-[#C9A84C]"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#C9A84C]"
        >
          <option value="">Tüm Roller</option>
          <option value="user">User</option>
          <option value="vip">VIP</option>
          <option value="moderator">Moderator</option>
          <option value="admin">Admin</option>
          <option value="super_admin">Super Admin</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#C9A84C]"
        >
          <option value="">Tüm Durumlar</option>
          <option value="active">Aktif</option>
          <option value="suspended">Askıda</option>
          <option value="banned">Banlı</option>
        </select>
        <span className="text-sm text-gray-500 self-center">
          {filtered.length} kullanıcı
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-700">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-800 border-b border-gray-700">
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Kullanıcı</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Rol</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Durum</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Coin</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Seviye</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Son Görülme</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-gray-800">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 bg-gray-700 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  Kullanıcı bulunamadı
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr
                  key={u._id}
                  onClick={() => onSelectUser(u._id)}
                  className="border-b border-gray-800 hover:bg-gray-800/50 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{u.username}</div>
                    <div className="text-xs text-gray-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full border ${
                        ROLE_COLORS[u.role] ?? ROLE_COLORS.user
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`font-medium ${STATUS_COLORS[u.status] ?? 'text-gray-400'}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-yellow-400 font-medium">
                    {u.coins.toLocaleString('tr-TR')}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-300">{u.level}</td>
                  <td className="px-4 py-3 text-right text-gray-500">
                    {timeAgo(u.lastSeenAt)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
