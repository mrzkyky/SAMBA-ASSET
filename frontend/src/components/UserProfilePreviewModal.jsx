import React, { useState } from 'react';
import {
  X,
  Mail,
  Building2,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Calendar,
  ZoomIn,
  Lock,
  User as UserIcon,
} from 'lucide-react';

export const RoleBadge = ({ role }) => {
  if (role === 'Super User') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 shadow-sm">
        Super User (Developer / Owner)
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
  if (role === 'Auditor') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20">
        Auditor (Read-Only)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-[#223B35] text-slate-600 dark:text-[#B8CCC3] border border-slate-200 dark:border-[#355047]">
      {role || 'Pengguna'}
    </span>
  );
};

const AVATAR_SIZE_CLASSES = {
  sm: 'w-7 h-7 text-xs rounded-lg',
  md: 'w-9 h-9 text-sm rounded-xl',
  lg: 'w-14 h-14 text-xl rounded-2xl',
  xl: 'w-24 h-24 text-3xl rounded-2xl',
};

export const UserAvatar = ({ user, username = '', size = 'sm', className = '' }) => {
  const displayName = user?.username || username || 'U';
  const sizeCls = AVATAR_SIZE_CLASSES[size] || AVATAR_SIZE_CLASSES.sm;

  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={`Foto profil ${displayName}`}
        className={`${sizeCls} object-cover border border-[#BBE5D7] dark:border-[#355047] shadow-sm shrink-0 bg-white dark:bg-[#142522] ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeCls} bg-[#DDF3EC] dark:bg-[#31584C]/50 border border-[#BBE5D7] dark:border-[#355047] flex items-center justify-center text-[#0F766E] dark:text-[#8DD6BB] font-bold uppercase shrink-0 select-none ${className}`}
    >
      {displayName.charAt(0)}
    </div>
  );
};

const formatJoinedDate = (dateStr) => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return '-';
  }
};

const UserProfilePreviewModal = ({ isOpen, onClose, targetUser, fallbackUsername = '' }) => {
  const [zoomAvatar, setZoomAvatar] = useState(false);

  if (!isOpen) return null;

  const displayName = targetUser?.username || fallbackUsername || 'Pengguna';
  const hasProfileRecord = Boolean(targetUser);
  const hasAvatar = Boolean(targetUser?.avatar);

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 bg-[#142522]/75 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Banner */}
        <div className="relative h-24 bg-[#183B3A] dark:bg-[#142522] border-b border-[#245451] dark:border-[#355047] px-5 pt-4 flex items-start justify-between">
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-white/10 text-[#DDF3EC] text-[10px] font-bold uppercase tracking-wider">
            <UserIcon className="w-3 h-3 text-[#8DD6BB]" />
            <span>Profil Pengguna SAMBA</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Tutup Profil"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Avatar & Primary Identity */}
        <div className="px-6 pb-6">
          <div className="flex items-end justify-between -mt-12 mb-4 gap-3">
            <div className="relative group">
              <div className="p-1 rounded-2xl bg-white dark:bg-[#1D332E] shadow-lg">
                <UserAvatar user={targetUser} username={displayName} size="xl" />
              </div>
              {hasAvatar && (
                <button
                  type="button"
                  onClick={() => setZoomAvatar(true)}
                  className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-[#183B3A]/85 hover:bg-[#0F766E] text-white shadow-md transition-all"
                  title="Perbesar Foto Profil"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {hasProfileRecord && (
              <div className="pb-1">
                {targetUser.is_verified ? (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                    Akun Aktif
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20">
                    <Clock className="w-3.5 h-3.5 mr-1" />
                    Menunggu Verifikasi
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="space-y-1 mb-4">
            <h3 className="text-lg font-black text-[#27332F] dark:text-[#F1F5F2]">{displayName}</h3>
            {hasProfileRecord ? (
              <div className="pt-0.5">
                <RoleBadge role={targetUser.role} />
              </div>
            ) : (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Detail akun tidak ditemukan di daftar aktif (kemungkinan akun lama atau sudah dihapus).
              </p>
            )}
          </div>

          {hasProfileRecord && (
            <div className="space-y-2.5 rounded-xl bg-[#F8F7F2] dark:bg-[#142522] border border-[#E4E5DC] dark:border-[#355047] p-3.5 text-xs">
              <div className="flex items-start space-x-2.5">
                <Building2 className="w-4 h-4 text-[#0F766E] dark:text-[#8DD6BB] mt-0.5 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#718078] dark:text-[#829A8F] block">
                    Cakupan Cabang
                  </span>
                  <span className="font-semibold text-[#27332F] dark:text-[#F1F5F2]">
                    {targetUser.branch
                      ? `${targetUser.branch.name} (${targetUser.branch.code})`
                      : 'Seluruh Indonesia (Nasional)'}
                  </span>
                </div>
              </div>

              {targetUser.email && (
                <div className="flex items-start space-x-2.5 pt-2 border-t border-[#E4E5DC] dark:border-[#355047]">
                  <Mail className="w-4 h-4 text-[#0F766E] dark:text-[#8DD6BB] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#718078] dark:text-[#829A8F] block">
                      Email Terdaftar
                    </span>
                    <span className="font-medium text-[#27332F] dark:text-[#F1F5F2] break-all">
                      {targetUser.email}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-start space-x-2.5 pt-2 border-t border-[#E4E5DC] dark:border-[#355047]">
                <Calendar className="w-4 h-4 text-[#0F766E] dark:text-[#8DD6BB] mt-0.5 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#718078] dark:text-[#829A8F] block">
                    Bergabung Sejak
                  </span>
                  <span className="font-medium text-[#27332F] dark:text-[#F1F5F2]">
                    {formatJoinedDate(targetUser.created_at)}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-[#E4E5DC] dark:border-[#355047]">
            <span className="inline-flex items-center space-x-1 text-[11px] text-[#718078] dark:text-[#829A8F]">
              <Lock className="w-3 h-3" />
              <span>Tampilan Read-Only</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-[#0F766E] hover:bg-[#16845B] text-white text-xs font-bold transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Avatar Zoom Lightbox */}
      {zoomAvatar && hasAvatar && (
        <div
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setZoomAvatar(false);
          }}
        >
          <div className="relative max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomAvatar(false)}
              className="absolute -top-10 right-0 p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white"
              aria-label="Tutup Preview Foto"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={targetUser.avatar}
              alt={`Foto profil ${displayName}`}
              className="w-full rounded-2xl border-2 border-white/20 shadow-2xl object-contain bg-[#142522]"
            />
            <div className="mt-2 text-center text-xs font-bold text-white">{displayName}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfilePreviewModal;
