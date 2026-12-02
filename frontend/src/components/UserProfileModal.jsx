import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  Building2,
  CheckCircle2,
  Clock,
  Calendar,
  Activity,
  Mail,
  RefreshCw,
  Edit3,
  PlusCircle,
  Trash2,
  ArrowRightLeft,
  User as UserIcon,
} from 'lucide-react';
import { getUserProfileById } from '../api';

export const RoleBadge = ({ role }) => {
  if (role === 'Super User') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 shadow-sm">
        Super User (Owner / Developer)
      </span>
    );
  }
  if (role === 'Super Admin') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#DDF3EC] dark:bg-[#31584C]/40 text-[#0F766E] dark:text-[#8DD6BB] border border-[#BBE5D7] dark:border-[#0F766E]/20">
        Super Admin (Nasional)
      </span>
    );
  }
  if (role === 'Branch Admin') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-500/10 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-500/20">
        Branch Admin (Khusus Cabang)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20">
      Auditor (Read-Only)
    </span>
  );
};

export const UserAvatar = ({ user, username, size = 'md', className = '' }) => {
  const displayName = user?.username || username || 'U';
  const avatarUrl = user?.avatar;

  const sizeMap = {
    xs: 'w-6 h-6 rounded-md text-[10px]',
    sm: 'w-7 h-7 rounded-lg text-xs',
    md: 'w-9 h-9 rounded-xl text-sm',
    lg: 'w-20 h-20 rounded-2xl text-2xl',
  };
  const sz = sizeMap[size] || sizeMap.md;

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={displayName}
        className={`${sz} object-cover border border-[#BBE5D7] dark:border-[#355047] bg-[#F8F7F2] dark:bg-[#142522] shrink-0 shadow-sm ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sz} bg-[#DDF3EC] dark:bg-[#31584C]/50 border border-[#BBE5D7] dark:border-[#355047] flex items-center justify-center text-[#0F766E] dark:text-[#8DD6BB] font-mono font-bold uppercase shrink-0 ${className}`}
    >
      {displayName.charAt(0)}
    </div>
  );
};

const MiniActionBadge = ({ action }) => {
  if (action === 'EDIT_ASET' || action === 'UPDATE_ASSET') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
        <Edit3 className="w-2.5 h-2.5 mr-1" />
        EDIT
      </span>
    );
  }
  if (action === 'MUTASI_ASET' || action === 'TRANSFER_ASSET') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
        <ArrowRightLeft className="w-2.5 h-2.5 mr-1" />
        MUTASI
      </span>
    );
  }
  if (action === 'TAMBAH_ASET' || action === 'CREATE_ASSET') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
        <PlusCircle className="w-2.5 h-2.5 mr-1" />
        TAMBAH
      </span>
    );
  }
  if (action === 'HAPUS_ASET' || action === 'DELETE_ASSET') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
        <Trash2 className="w-2.5 h-2.5 mr-1" />
        HAPUS
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-[#DDF3EC] dark:bg-[#31584C]/40 text-[#0F766E] dark:text-[#8DD6BB] border border-[#0F766E]/20">
      <ShieldCheck className="w-2.5 h-2.5 mr-1" />
      {action}
    </span>
  );
};

const UserProfileModal = ({ isOpen, onClose, targetUser, currentUser }) => {
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !targetUser) {
      setProfileData(null);
      setError('');
      return;
    }

    const identifier = targetUser.id || targetUser.username;
    if (!identifier) return;

    let cancelled = false;
    setLoading(true);
    setError('');
    getUserProfileById(identifier)
      .then((res) => {
        if (!cancelled) {
          setProfileData(res);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.error || 'Detail aktivitas user tidak tersedia.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, targetUser]);

  if (!isOpen || !targetUser) return null;

  const displayUser = profileData?.user || targetUser;
  const recentActivities = profileData?.recent_activities || [];
  const totalActivities = profileData?.total_activities ?? 0;
  const isSelf = currentUser && (currentUser.id === displayUser.id || currentUser.username === displayUser.username);
  const joinedStr = displayUser?.created_at
    ? new Date(displayUser.created_at).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '-';

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 bg-[#142522]/75 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Top Banner */}
        <div className="relative z-0 bg-gradient-to-r from-[#183B3A] to-[#0F766E] px-6 pt-5 pb-14 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-widest text-[#A8D3C8]">
            <UserIcon className="w-3.5 h-3.5" />
            <span>Profil Pengguna SAMBA</span>
          </div>
        </div>

        {/* Profile Identity Card */}
        <div className="relative z-10 px-6 pb-6 -mt-10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="p-1 rounded-2xl bg-white dark:bg-[#1D332E] shadow-lg self-start shrink-0">
              <UserAvatar user={displayUser} size="lg" />
            </div>

            <div className="flex-1 min-w-0 sm:pt-12">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-black text-[#27332F] dark:text-[#F1F5F2] truncate">
                  {displayUser.username}
                </h3>
                {isSelf && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0F766E] text-white">
                    Akun Anda
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <RoleBadge role={displayUser.role || 'User'} />
                {displayUser.is_verified ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Aktif
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20">
                    <Clock className="w-3 h-3 mr-1" />
                    Menunggu OTP
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-[#142522] border border-[#E4E5DC] dark:border-[#355047]">
              <div className="text-[10px] font-bold uppercase text-[#718078] dark:text-[#829A8F] flex items-center space-x-1 mb-1">
                <Building2 className="w-3 h-3 text-[#0F766E] dark:text-[#8DD6BB]" />
                <span>Cakupan Cabang</span>
              </div>
              <div className="font-bold text-[#27332F] dark:text-[#F1F5F2]">
                {displayUser.branch
                  ? `${displayUser.branch.name} (${displayUser.branch.code})`
                  : 'Seluruh Indonesia (Nasional)'}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-[#142522] border border-[#E4E5DC] dark:border-[#355047]">
              <div className="text-[10px] font-bold uppercase text-[#718078] dark:text-[#829A8F] flex items-center space-x-1 mb-1">
                <Calendar className="w-3 h-3 text-[#0F766E] dark:text-[#8DD6BB]" />
                <span>Bergabung Sejak</span>
              </div>
              <div className="font-bold text-[#27332F] dark:text-[#F1F5F2]">{joinedStr}</div>
            </div>

            <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-[#142522] border border-[#E4E5DC] dark:border-[#355047]">
              <div className="text-[10px] font-bold uppercase text-[#718078] dark:text-[#829A8F] flex items-center space-x-1 mb-1">
                <Activity className="w-3 h-3 text-[#0F766E] dark:text-[#8DD6BB]" />
                <span>Total Aktivitas Audit</span>
              </div>
              <div className="font-bold text-[#0F766E] dark:text-[#8DD6BB]">
                {loading ? 'Memuat...' : `${totalActivities} Aktivitas Tercatat`}
              </div>
            </div>

            {displayUser.email && (
              <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-[#142522] border border-[#E4E5DC] dark:border-[#355047]">
                <div className="text-[10px] font-bold uppercase text-[#718078] dark:text-[#829A8F] flex items-center space-x-1 mb-1">
                  <Mail className="w-3 h-3 text-[#0F766E] dark:text-[#8DD6BB]" />
                  <span>Email Terdaftar</span>
                </div>
                <div className="font-semibold text-[#27332F] dark:text-[#F1F5F2] truncate" title={displayUser.email}>
                  {displayUser.email}
                </div>
              </div>
            )}
          </div>

          {/* Recent User Audit Activities */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#718078] dark:text-[#829A8F]">
                Riwayat Aktivitas Terbaru
              </h4>
              {loading && <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#0F766E] dark:text-[#8DD6BB]" />}
            </div>

            {error && !profileData ? (
              <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-[#142522] border border-[#E4E5DC] dark:border-[#355047] text-xs text-[#718078] dark:text-[#829A8F]">
                {error}
              </div>
            ) : !loading && recentActivities.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#F8F7F2] dark:bg-[#142522] border border-[#E4E5DC] dark:border-[#355047] text-xs text-center text-[#718078] dark:text-[#829A8F]">
                Belum ada riwayat perubahan yang tercatat untuk akun ini.
              </div>
            ) : (
              <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                {recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="p-2.5 rounded-xl bg-[#F8F7F2] dark:bg-[#142522] border border-[#E4E5DC] dark:border-[#355047] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <MiniActionBadge action={act.action} />
                      <span className="text-[10px] font-mono text-[#718078] dark:text-[#829A8F]">
                        {new Date(act.created_at).toLocaleString('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#27332F] dark:text-[#B8CCC3] break-words leading-relaxed">
                      {act.details || '-'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2 border-t border-[#E4E5DC] dark:border-[#355047]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#16845B] text-white text-xs font-bold transition-colors"
            >
              Tutup Profil
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfileModal;
