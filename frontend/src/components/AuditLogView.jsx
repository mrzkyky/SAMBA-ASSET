import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  User,
  Calendar,
  RefreshCw,
  Search,
  History,
  ArrowRight,
  Edit3,
  PlusCircle,
  Trash2,
  ArrowRightLeft,
  Filter,
  CheckCircle,
  Eye,
} from 'lucide-react';
import { getAuditLogs } from '../api';
import UserProfilePreviewModal, { UserAvatar } from './UserProfilePreviewModal';

const ActionBadge = ({ action }) => {
  if (action === 'EDIT_ASET' || action === 'UPDATE_ASSET') {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 shadow-sm">
        <Edit3 className="w-3 h-3 mr-1.5" />
        EDIT ASET
      </span>
    );
  }
  if (action === 'MUTASI_ASET' || action === 'TRANSFER_ASSET') {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-violet-500/10 text-violet-400 border border-violet-500/30 shadow-sm">
        <ArrowRightLeft className="w-3 h-3 mr-1.5" />
        MUTASI ASET
      </span>
    );
  }
  if (action === 'TAMBAH_ASET' || action === 'CREATE_ASSET') {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-sm">
        <PlusCircle className="w-3 h-3 mr-1.5" />
        TAMBAH ASET
      </span>
    );
  }
  if (action === 'HAPUS_ASET' || action === 'DELETE_ASSET') {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30 shadow-sm">
        <Trash2 className="w-3 h-3 mr-1.5" />
        HAPUS ASET
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-[#DDF3EC] dark:bg-[#31584C]/40 text-[#0F766E] dark:text-[#8DD6BB] border border-[#0F766E]/30 shadow-sm">
      <ShieldCheck className="w-3 h-3 mr-1.5" />
      {action}
    </span>
  );
};

// Formatter to render delta changes with highlighting
const FormattedDetails = ({ details, action }) => {
  if (!details) return <span className="text-[#718078] dark:text-[#829A8F] italic">Tidak ada rincian</span>;

  // If details contain arrow ➔ for edit delta
  if (details.includes('➔')) {
    const parts = details.split(': ');
    const prefix = parts.length > 1 ? parts[0] + ':' : '';
    const body = parts.length > 1 ? parts.slice(1).join(': ') : details;
    const diffs = body.split(' | ');

    return (
      <div className="space-y-1.5">
        {prefix && <div className="text-xs font-bold text-[#27332F] dark:text-[#F1F5F2] mb-1">{prefix}</div>}
        <div className="flex flex-wrap gap-1.5">
          {diffs.map((diff, idx) => {
            if (diff.includes('➔')) {
              const [param, values] = diff.includes(':') ? diff.split(/:(.+)/) : ['', diff];
              const [oldVal, newVal] = (values || diff).split('➔');
              return (
                <div
                  key={idx}
                  className="inline-flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2.5 py-1 text-xs"
                >
                  {param && <span className="font-semibold text-[#718078] dark:text-[#829A8F]">{param.trim()}:</span>}
                  <span className="text-rose-400/90 line-through bg-rose-500/10 px-1.5 py-0.5 rounded text-[11px]">
                    {oldVal?.trim()}
                  </span>
                  <ArrowRight className="w-3 h-3 text-[#0F766E] dark:text-[#8DD6BB] shrink-0" />
                  <span className="text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded text-[11px]">
                    {newVal?.trim()}
                  </span>
                </div>
              );
            }
            return (
              <span key={idx} className="text-xs text-[#27332F] dark:text-[#B8CCC3] bg-white dark:bg-[#1D332E] px-2 py-0.5 rounded border border-[#E4E5DC] dark:border-[#355047]">
                {diff}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  return <p className="text-xs text-[#27332F] dark:text-[#F1F5F2] leading-relaxed break-words">{details}</p>;
};

const AuditLogView = ({ user: currentUser = null, usersDirectory = [] }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAction, setSelectedAction] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedProfileTarget, setSelectedProfileTarget] = useState(null);

  const isAuditor = currentUser?.role === 'Auditor' && currentUser?.username !== 'admin';

  const resolveActorProfile = (log) => {
    if (log.actor_profile) return log.actor_profile;
    if (log.user_id) {
      const byId = usersDirectory.find((u) => u.id === log.user_id);
      if (byId) return byId;
    }
    if (log.username) {
      const lower = log.username.toLowerCase();
      const byName = usersDirectory.find((u) => (u.username || '').toLowerCase() === lower);
      if (byName) return byName;
    }
    return null;
  };

  const fetchLogs = useCallback(async (targetPage = page, action = selectedAction, query = searchQuery) => {
    setLoading(true);
    setError('');
    try {
      const res = await getAuditLogs({
        page: targetPage,
        limit: 25,
        action: action || undefined,
        q: query.trim() || undefined,
      });
      setLogs(res.data || []);
      setTotalPages(res.total_pages || 1);
      setTotalCount(res.total || 0);
    } catch (err) {
      setError('Gagal memuat catatan log riwayat perubahan.');
    } finally {
      setLoading(false);
    }
  }, [page, selectedAction, searchQuery]);

  useEffect(() => {
    fetchLogs(1, selectedAction, searchQuery);
    setPage(1);
  }, [selectedAction]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchLogs(1, selectedAction, searchQuery);
    setPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      fetchLogs(newPage, selectedAction, searchQuery);
    }
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#1D332E] border border-slate-200 dark:border-[#355047] shadow-sm space-y-5 p-4 sm:p-6 transition-colors">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-[#355047] pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-[#F1F5F2] flex items-center space-x-2">
            <History className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            <span>Riwayat Perubahan & Audit Trail Aset</span>
          </h2>
          <p className="text-xs text-[#718078] dark:text-[#829A8F] dark:text-[#829A8F] mt-0.5">
            Lacak riwayat terakhir kali data aset diedit, nilai sebelumnya (sebelum salah input), mutasi, dan penambahan aset.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <span className="text-xs font-semibold text-slate-600 dark:text-[#829A8F] bg-slate-100 dark:bg-[#142522] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#355047]">
            Total: <strong className="text-[#0F766E] dark:text-[#8DD6BB]">{totalCount}</strong> Aktivitas
          </span>
          <button
            type="button"
            onClick={() => fetchLogs(page, selectedAction, searchQuery)}
            className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#1D332E] dark:hover:bg-[#2B4840] dark:text-[#B8CCC3] text-xs font-semibold flex items-center space-x-1.5 transition-all active:scale-95"
            title="Segarkan data log"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0F766E] dark:text-[#8DD6BB]' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#F8FAFC] dark:bg-[#142522]/60 p-3 rounded-xl border border-slate-200 dark:border-[#355047]">
        {/* Action Type Filter Pills */}
        <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-1">
          <button
            type="button"
            onClick={() => setSelectedAction('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 active:scale-95 ${
              selectedAction === ''
                ? 'bg-[#0F766E] text-white shadow-md shadow-[#0F766E]/20'
                : 'bg-white dark:bg-[#172A27] text-slate-600 dark:text-[#829A8F] hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-[#355047]'
            }`}
          >
            Semua ({totalCount})
          </button>

          <button
            type="button"
            onClick={() => setSelectedAction('EDIT_ASET')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 active:scale-95 ${
              selectedAction === 'EDIT_ASET'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-white dark:bg-[#172A27] text-slate-600 dark:text-[#829A8F] hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-[#355047]'
            }`}
          >
            ✏️ Edit Aset
          </button>

          <button
            type="button"
            onClick={() => setSelectedAction('TAMBAH_ASET')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 active:scale-95 ${
              selectedAction === 'TAMBAH_ASET'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'bg-white dark:bg-[#172A27] text-slate-600 dark:text-[#829A8F] hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-[#355047]'
            }`}
          >
            ➕ Tambah Aset
          </button>

          <button
            type="button"
            onClick={() => setSelectedAction('MUTASI_ASET')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 active:scale-95 ${
              selectedAction === 'MUTASI_ASET'
                ? 'bg-violet-600 text-white shadow-md shadow-violet-600/20'
                : 'bg-white dark:bg-[#172A27] text-slate-600 dark:text-[#829A8F] hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-[#355047]'
            }`}
          >
            🔄 Mutasi Aset
          </button>

          <button
            type="button"
            onClick={() => setSelectedAction('HAPUS_ASET')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 active:scale-95 ${
              selectedAction === 'HAPUS_ASET'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                : 'bg-white dark:bg-[#172A27] text-slate-600 dark:text-[#829A8F] hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-[#355047]'
            }`}
          >
            🗑️ Hapus Aset
          </button>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex items-center space-x-2 shrink-0">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#718078] dark:text-[#829A8F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari SN, Merek, User, Site..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-[#172A27] border border-slate-200 dark:border-[#355047] rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-[#F1F5F2] placeholder:text-[#718078] dark:text-[#829A8F] focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs shrink-0 active:scale-95"
          >
            Cari
          </button>
        </form>
      </div>

      {error && <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 p-3 rounded-xl border border-rose-200 dark:border-rose-500/20">{error}</p>}

      {/* Activity Logs Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#355047]">
        <table className="w-full text-left text-xs text-slate-700 dark:text-[#B8CCC3]">
          <thead className="bg-slate-50 dark:bg-[#142522] text-slate-600 dark:text-[#829A8F] uppercase font-semibold border-b border-slate-200 dark:border-[#355047]">
            <tr>
              <th className="py-3.5 px-4">Waktu Kejadian</th>
              <th className="py-3.5 px-4">Pengubah (User &amp; Profil)</th>
              <th className="py-3.5 px-4">Jenis Aksi</th>
              <th className="py-3.5 px-4">Rincian Perubahan (Sebelum ➔ Sesudah)</th>
              {!isAuditor && <th className="py-3.5 px-4 text-right">Alamat IP</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#355047]/60 bg-white dark:bg-[#1D332E]">
            {loading ? (
              <tr>
                <td colSpan={isAuditor ? 4 : 5} className="py-10 text-center text-slate-500">
                  <div className="flex items-center justify-center space-x-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-[#0F766E] dark:text-[#8DD6BB]" />
                    <span>Memuat riwayat log perubahan data...</span>
                  </div>
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={isAuditor ? 4 : 5} className="py-10 text-center text-slate-500">
                  Belum ada catatan log aktivitas yang sesuai kriteria pencarian.
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const actor = resolveActorProfile(log);
                return (
                <tr key={log.id} className="hover:bg-[#F8F7F2] dark:hover:bg-[#223B35]/60 transition-colors">
                  {/* Timestamp */}
                  <td className="py-3.5 px-4 text-[#718078] dark:text-[#829A8F] font-mono align-top whitespace-nowrap">
                    <div className="flex items-center text-[11px]">
                      <Calendar className="w-3.5 h-3.5 mr-1.5 text-[#718078] dark:text-[#829A8F] shrink-0" />
                      <span>{new Date(log.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    </div>
                  </td>

                  {/* Username & Clickable Actor Profile */}
                  <td className="py-3.5 px-4 align-top whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedProfileTarget({ user: actor, fallbackUsername: log.username })}
                      className="group inline-flex items-center space-x-2.5 text-left px-2 py-1 -mx-2 -my-1 rounded-xl hover:bg-[#DDF3EC]/70 dark:hover:bg-[#31584C]/50 transition-all"
                      title="Klik untuk melihat foto profil & detail pengguna ini"
                    >
                      <UserAvatar user={actor} username={log.username} size="md" />
                      <div className="min-w-0">
                        <div className="flex items-center space-x-1 font-bold text-[#0F766E] dark:text-[#8DD6BB] group-hover:underline">
                          <span>{actor?.username || log.username}</span>
                          <Eye className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                        </div>
                        <div className="text-[10px] font-medium text-[#718078] dark:text-[#829A8F]">
                          {actor?.role || 'Lihat Profil'}
                        </div>
                      </div>
                    </button>
                  </td>

                  {/* Action Badge */}
                  <td className="py-3.5 px-4 align-top whitespace-nowrap">
                    <ActionBadge action={log.action} />
                  </td>

                  {/* Details with Delta Diff */}
                  <td className="py-3.5 px-4 text-[#27332F] dark:text-[#F1F5F2] align-top">
                    <FormattedDetails details={log.details} action={log.action} />
                  </td>

                  {/* IP Address (Admins only) */}
                  {!isAuditor && (
                    <td className="py-3.5 px-4 text-right font-mono text-[#718078] dark:text-[#829A8F] text-[11px] align-top whitespace-nowrap">
                      {log.ip_address || '127.0.0.1'}
                    </td>
                  )}
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Actor Profile & Avatar Preview Modal */}
      <UserProfilePreviewModal
        isOpen={Boolean(selectedProfileTarget)}
        onClose={() => setSelectedProfileTarget(null)}
        targetUser={selectedProfileTarget?.user}
        fallbackUsername={selectedProfileTarget?.fallbackUsername || ''}
      />

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 border-t border-[#E4E5DC] dark:border-[#355047]">
          <span className="text-xs text-[#718078] dark:text-[#829A8F]">
            Halaman <strong className="text-[#27332F] dark:text-[#F1F5F2]">{page}</strong> dari <strong className="text-[#27332F] dark:text-[#F1F5F2]">{totalPages}</strong>
          </span>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => handlePageChange(page - 1)}
              className="px-3 py-1.5 rounded-lg bg-[#F4F2EB] dark:bg-[#223B35] hover:bg-[#EAE7DC] dark:hover:bg-[#2B4840] text-[#27332F] dark:text-[#B8CCC3] text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => handlePageChange(page + 1)}
              className="px-3 py-1.5 rounded-lg bg-[#F4F2EB] dark:bg-[#223B35] hover:bg-[#EAE7DC] dark:hover:bg-[#2B4840] text-[#27332F] dark:text-[#B8CCC3] text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default AuditLogView;
