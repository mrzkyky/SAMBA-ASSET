import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  CheckCircle2,
  Clock,
  Lock,
  Building2,
  Eye,
  RefreshCw,
} from 'lucide-react';
import UserProfilePreviewModal, { RoleBadge, UserAvatar } from './UserProfilePreviewModal';

const ROLE_FILTERS = ['', 'Super User', 'Super Admin', 'Branch Admin', 'Auditor'];

const UserDirectoryView = ({ users = [], currentUser = null, onRefresh }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [previewUser, setPreviewUser] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setRefreshing(false), 350);
    }
  };

  const roleCounts = useMemo(() => {
    const counts = { all: users.length };
    ROLE_FILTERS.slice(1).forEach((r) => {
      counts[r] = users.filter((u) => u.role === r).length;
    });
    return counts;
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (selectedRole && u.role !== selectedRole) return false;
      if (!q) return true;
      const branchLabel = u.branch ? `${u.branch.name} ${u.branch.code}`.toLowerCase() : 'nasional seluruh indonesia';
      return (
        (u.username || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q) ||
        branchLabel.includes(q)
      );
    });
  }, [users, selectedRole, searchQuery]);

  return (
    <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-sm space-y-5 transition-colors">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E4E5DC] dark:border-[#355047] pb-4">
        <div>
          <h2 className="text-lg font-bold text-[#27332F] dark:text-[#F1F5F2] flex items-center space-x-2">
            <Users className="w-5 h-5 text-[#0F766E] dark:text-[#8DD6BB]" />
            <span>Daftar Pengguna SAMBA</span>
          </h2>
          <p className="text-xs text-[#718078] dark:text-[#829A8F] mt-0.5">
            Direktori seluruh akun yang terdaftar di sistem SAMBA. Klik pengguna untuk melihat foto profil &amp; detailnya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#F8F7F2] dark:bg-[#142522] border border-[#E4E5DC] dark:border-[#355047] text-xs font-semibold text-[#52635B] dark:text-[#B8CCC3]">
            <Lock className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#8DD6BB]" />
            <span>Lihat Saja • Kelola User khusus Developer</span>
          </span>
          {onRefresh && (
            <button
              type="button"
              onClick={handleRefresh}
              className="px-3 py-1.5 rounded-xl bg-[#F8F7F2] hover:bg-[#EAE7DC] dark:bg-[#223B35] dark:hover:bg-[#2B4840] border border-[#E4E5DC] dark:border-[#355047] text-xs font-semibold text-[#27332F] dark:text-[#F1F5F2] flex items-center space-x-1.5 transition-all active:scale-95"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#0F766E] dark:text-[#8DD6BB]' : ''}`} />
              <span>Segarkan</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#F8F7F2] dark:bg-[#142522]/70 p-3 rounded-xl border border-[#E4E5DC] dark:border-[#355047]">
        <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-0.5">
          {ROLE_FILTERS.map((roleOpt) => {
            const active = selectedRole === roleOpt;
            const count = roleOpt ? roleCounts[roleOpt] || 0 : roleCounts.all;
            return (
              <button
                key={roleOpt || 'all'}
                type="button"
                onClick={() => setSelectedRole(roleOpt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 active:scale-95 ${
                  active
                    ? 'bg-[#183B3A] dark:bg-[#31584C] text-white shadow-sm'
                    : 'bg-white dark:bg-[#1D332E] text-[#52635B] dark:text-[#B8CCC3] hover:text-[#27332F] dark:hover:text-white border border-[#E4E5DC] dark:border-[#355047]'
                }`}
              >
                {roleOpt || 'Semua'} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-72">
          <Search className="w-3.5 h-3.5 text-[#718078] dark:text-[#829A8F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari username, role, cabang..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2] placeholder:text-[#718078] dark:placeholder:text-[#829A8F] focus:border-[#0F766E] focus:outline-none"
          />
        </div>
      </div>

      {/* Directory Cards / Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E4E5DC] dark:border-[#355047]">
        <table className="w-full text-left text-xs text-[#27332F] dark:text-[#B8CCC3]">
          <thead className="bg-[#F8F7F2] dark:bg-[#142522] text-[#718078] dark:text-[#829A8F] uppercase font-semibold border-b border-[#E4E5DC] dark:border-[#355047]">
            <tr>
              <th className="py-3 px-4">Pengguna</th>
              <th className="py-3 px-4 text-center">Tingkat Akses (Role)</th>
              <th className="py-3 px-4">Cakupan Cabang</th>
              <th className="py-3 px-4 text-center">Status Akun</th>
              <th className="py-3 px-4 text-right">Profil</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E5DC]/70 dark:divide-[#355047] bg-white dark:bg-[#1D332E]">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="5" className="py-10 text-center text-[#718078] dark:text-[#829A8F]">
                  Tidak ada pengguna yang sesuai kriteria pencarian.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => {
                const isSelf = currentUser && u.id === currentUser.id;
                return (
                  <tr
                    key={u.id}
                    onClick={() => setPreviewUser(u)}
                    className="hover:bg-[#F8F7F2] dark:hover:bg-[#223B35]/70 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-bold text-[#27332F] dark:text-[#F1F5F2]">
                      <div className="flex items-center space-x-2.5">
                        <UserAvatar user={u} size="md" />
                        <div className="min-w-0">
                          <div className="flex items-center space-x-1.5">
                            <span className="truncate">{u.username}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#DDF3EC] dark:bg-[#31584C] text-[#0F766E] dark:text-[#8DD6BB]">
                                Anda
                              </span>
                            )}
                          </div>
                          {u.email && (
                            <div className="text-[11px] font-normal text-[#718078] dark:text-[#829A8F] truncate">
                              {u.email}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <RoleBadge role={u.role} />
                    </td>

                    <td className="py-3 px-4 font-semibold text-[#0F766E] dark:text-[#8DD6BB]">
                      <div className="flex items-center space-x-1.5">
                        <Building2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span>
                          {u.branch ? `${u.branch.name} (${u.branch.code})` : 'Seluruh Indonesia (Nasional)'}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center">
                      {u.is_verified ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Aktif
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20">
                          <Clock className="w-3 h-3 mr-1" />
                          Menunggu Verifikasi
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewUser(u);
                        }}
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-[#F8F7F2] hover:bg-[#DDF3EC] dark:bg-[#223B35] dark:hover:bg-[#31584C] text-[#0F766E] dark:text-[#8DD6BB] border border-[#E4E5DC] dark:border-[#355047] text-[11px] font-bold transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Lihat Profil</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <UserProfilePreviewModal
        isOpen={Boolean(previewUser)}
        onClose={() => setPreviewUser(null)}
        targetUser={previewUser}
      />
    </div>
  );
};

export default UserDirectoryView;
