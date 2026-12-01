import React, { useState, useRef } from 'react';
import {
  User as UserIcon,
  Camera,
  Trash2,
  Save,
  KeyRound,
  Mail,
  Shield,
  Building2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  Lock,
  Send,
} from 'lucide-react';
import { updateMyProfile, requestPasswordReset, confirmPasswordReset } from '../api';

// Compress and square-crop uploaded image on canvas to keep payload lightweight (<50KB)
const processAvatarFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('File yang dipilih bukan gambar yang valid.'));
      img.onload = () => {
        const targetSize = 256;
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');

        // Center-crop square
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetSize, targetSize);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve(dataUrl);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

const ProfileManager = ({ user, onProfileUpdated }) => {
  // Profile edit state
  const [username, setUsername] = useState(user?.username || '');
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
  const [avatarChanged, setAvatarChanged] = useState(false);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const fileInputRef = useRef(null);

  // Reset Password via OTP state
  const [resetStep, setResetStep] = useState('idle'); // 'idle' | 'otp_sent' | 'done'
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [resetErr, setResetErr] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const startCooldown = () => {
    setCooldown(60);
    const timer = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileErr('');
    setProfileMsg('');

    if (!file.type.startsWith('image/')) {
      setProfileErr('Pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileErr('Ukuran file terlalu besar (maksimal 5 MB sebelum kompresi).');
      return;
    }

    try {
      const dataUrl = await processAvatarFile(file);
      setAvatarPreview(dataUrl);
      setAvatarChanged(true);
      setRemoveAvatar(false);
    } catch (err) {
      setProfileErr(err.message || 'Gagal memproses foto profil.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarPreview('');
    setAvatarChanged(true);
    setRemoveAvatar(true);
    setProfileMsg('');
    setProfileErr('');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileErr('');
    setProfileMsg('');

    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3) {
      setProfileErr('Username minimal harus 3 karakter.');
      return;
    }

    setSavingProfile(true);
    try {
      const payload = {
        username: trimmedUsername,
        ...(avatarChanged && !removeAvatar ? { avatar: avatarPreview } : {}),
        ...(removeAvatar ? { remove_avatar: true } : {}),
      };
      const res = await updateMyProfile(payload);
      if (res?.data?.token && res?.data?.user) {
        if (onProfileUpdated) onProfileUpdated(res.data);
      }
      setAvatarChanged(false);
      setRemoveAvatar(false);
      setProfileMsg(res.message || 'Profil berhasil diperbarui!');
    } catch (err) {
      setProfileErr(err.response?.data?.error || 'Gagal menyimpan perubahan profil.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestResetOTP = async () => {
    if (!user?.email) {
      setResetErr('Akun ini belum memiliki email terdaftar.');
      return;
    }
    setResetLoading(true);
    setResetErr('');
    setResetMsg('');

    try {
      const res = await requestPasswordReset({ email: user.email });
      setResetStep('otp_sent');
      setResetMsg(res.message || `Kode OTP Reset Password telah dikirim ke ${user.email}.`);
      startCooldown();
    } catch (err) {
      setResetErr(err.response?.data?.error || 'Gagal mengirim permintaan reset password.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleConfirmResetPassword = async (e) => {
    e.preventDefault();
    setResetErr('');
    setResetMsg('');

    if (otpCode.trim().length < 6) {
      setResetErr('Masukkan 6-digit kode OTP dari email Anda.');
      return;
    }
    if (newPassword.length < 6) {
      setResetErr('Password baru minimal harus 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetErr('Konfirmasi password baru tidak cocok.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await confirmPasswordReset({
        email: user.email,
        otp: otpCode.trim(),
        new_password: newPassword,
      });
      setResetMsg(res.message || 'Password Anda berhasil diperbarui!');
      setResetStep('done');
      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setResetErr(err.response?.data?.error || 'Kode OTP tidak valid atau sudah kadaluwarsa.');
    } finally {
      setResetLoading(false);
    }
  };

  const initials = user?.username ? user.username.slice(0, 2).toUpperCase() : 'SA';

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-[#183B3A] dark:bg-[#223B35] border-2 border-[#D9A441]/60 flex items-center justify-center shrink-0 shadow-md">
            {avatarPreview ? (
              <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <span className="text-xl sm:text-2xl font-black text-[#D9A441]">{initials}</span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#27332F] dark:text-[#F1F5F2] truncate">
                {user?.username || 'Pengguna'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DDF3EC] text-[#0F766E] border border-[#BBE5D7] dark:bg-[#31584C] dark:text-[#8DD6BB] dark:border-[#355047]">
                {user?.role || 'User'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-[#718078] dark:text-[#B8CCC3]">
              <span className="inline-flex items-center space-x-1">
                <Mail className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#8DD6BB]" />
                <span>{user?.email || '-'}</span>
              </span>
              <span className="inline-flex items-center space-x-1">
                <Building2 className="w-3.5 h-3.5 text-[#D9A441]" />
                <span>{user?.branch ? `${user.branch.name} (${user.branch.code})` : 'Nasional (Semua Cabang)'}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-[#DDF3EC] text-[#16845B] border border-[#BBE5D7] dark:bg-[#31584C]/50 dark:text-[#8DD6BB] dark:border-[#355047]">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
            Akun Terverifikasi
          </span>
        </div>
      </div>

      {/* 2-Column Layout: Left = Edit Username & Avatar, Right = Request Reset Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* LEFT CARD: FOTO PROFIL & GANTI USERNAME */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-sm space-y-5">
          <div className="flex items-center space-x-2.5 pb-3 border-b border-[#F4F2EB] dark:border-[#355047]">
            <div className="p-2 rounded-xl bg-[#DDF3EC] dark:bg-[#31584C] text-[#0F766E] dark:text-[#8DD6BB]">
              <UserIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#27332F] dark:text-[#F1F5F2]">
                Identitas & Foto Profil
              </h3>
              <p className="text-[11px] text-[#718078] dark:text-[#829A8F]">
                Ubah nama tampilan (username) serta unggah foto profil Anda.
              </p>
            </div>
          </div>

          {profileErr && (
            <div className="p-3 rounded-xl bg-[#FDF0F0] dark:bg-[#C94B4B]/20 border border-[#F8D2D2] dark:border-[#C94B4B]/40 text-[#C94B4B] dark:text-[#FFA4A4] text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{profileErr}</span>
            </div>
          )}

          {profileMsg && (
            <div className="p-3 rounded-xl bg-[#DDF3EC] dark:bg-[#31584C]/50 border border-[#BBE5D7] dark:border-[#355047] text-[#16845B] dark:text-[#8DD6BB] text-xs flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{profileMsg}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            {/* Avatar Uploader */}
            <div className="p-4 rounded-xl bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#183B3A] border border-[#D9A441]/50 flex items-center justify-center shrink-0">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-base font-black text-[#D9A441]">{initials}</span>
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold text-[#27332F] dark:text-[#F1F5F2]">Foto Profil Akun</div>
                  <div className="text-[11px] text-[#718078] dark:text-[#829A8F]">
                    Format JPG/PNG/WebP • Otomatis disesuaikan 256×256px
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#F4F2EB] text-[#0F766E] border border-[#BBE5D7] dark:bg-[#1D332E] dark:hover:bg-[#2B4840] dark:text-[#8DD6BB] dark:border-[#355047] text-xs font-bold flex items-center space-x-1.5 transition-all shadow-sm"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{avatarPreview ? 'Ganti Foto' : 'Upload Foto'}</span>
                </button>
                {avatarPreview && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="p-1.5 rounded-xl bg-[#FDF0F0] hover:bg-[#FBE4E4] text-[#C94B4B] border border-[#F8D2D2] dark:bg-[#C94B4B]/20 dark:text-[#FFA4A4] dark:border-[#C94B4B]/40 transition-colors"
                    title="Hapus Foto Profil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Username Field */}
            <div>
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                Username *
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username baru..."
                className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3.5 py-2.5 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
              />
              <p className="text-[10px] text-[#718078] dark:text-[#829A8F] mt-1">
                Perubahan username akan langsung memperbarui sesi aktif Anda secara otomatis.
              </p>
            </div>

            {/* Read-Only Metadata */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[#718078] dark:text-[#829A8F] block mb-1">
                  Email Terdaftar
                </label>
                <div className="px-3 py-2 rounded-xl bg-[#F4F2EB] dark:bg-[#142522] border border-[#E4E5DC] dark:border-[#355047] text-xs text-[#718078] dark:text-[#B8CCC3] truncate">
                  {user?.email || '-'}
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#718078] dark:text-[#829A8F] block mb-1">
                  Hak Akses (Role)
                </label>
                <div className="px-3 py-2 rounded-xl bg-[#F4F2EB] dark:bg-[#142522] border border-[#E4E5DC] dark:border-[#355047] text-xs font-bold text-[#0F766E] dark:text-[#8DD6BB] flex items-center space-x-1.5">
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{user?.role || '-'}</span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs flex items-center space-x-2 shadow-md shadow-[#0F766E]/20 transition-all active:scale-95 disabled:opacity-50"
              >
                {savingProfile ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{savingProfile ? 'Menyimpan...' : 'Simpan Perubahan Profil'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT CARD: REQUEST RESET PASSWORD VIA OTP EMAIL */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-sm space-y-5">
          <div className="flex items-center space-x-2.5 pb-3 border-b border-[#F4F2EB] dark:border-[#355047]">
            <div className="p-2 rounded-xl bg-[#FDF6E9] dark:bg-[#D9A441]/15 text-[#C58B32] dark:text-[#D9A441] border border-[#F5E2BE] dark:border-[#D9A441]/30">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#27332F] dark:text-[#F1F5F2]">
                Keamanan & Request Reset Password
              </h3>
              <p className="text-[11px] text-[#718078] dark:text-[#829A8F]">
                Ajukan permintaan reset password dengan verifikasi kode OTP ke email terdaftar Anda.
              </p>
            </div>
          </div>

          {resetErr && (
            <div className="p-3 rounded-xl bg-[#FDF0F0] dark:bg-[#C94B4B]/20 border border-[#F8D2D2] dark:border-[#C94B4B]/40 text-[#C94B4B] dark:text-[#FFA4A4] text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{resetErr}</span>
            </div>
          )}

          {resetMsg && (
            <div className="p-3 rounded-xl bg-[#DDF3EC] dark:bg-[#31584C]/50 border border-[#BBE5D7] dark:border-[#355047] text-[#16845B] dark:text-[#8DD6BB] text-xs flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{resetMsg}</span>
            </div>
          )}

          {resetStep === 'idle' || resetStep === 'done' ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] space-y-2 text-xs text-[#718078] dark:text-[#B8CCC3]">
                <p>
                  Untuk melindungi akses akun Anda, sistem akan mengirimkan <strong>kode verifikasi OTP 6-digit</strong> ke alamat email resmi Anda:
                </p>
                <div className="px-3 py-2 rounded-lg bg-white dark:bg-[#172A27] border border-[#E4E5DC] dark:border-[#355047] font-mono font-bold text-[#0F766E] dark:text-[#8DD6BB] flex items-center space-x-2">
                  <Mail className="w-4 h-4 shrink-0" />
                  <span className="truncate">{user?.email || 'Email belum diatur'}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRequestResetOTP}
                disabled={resetLoading || !user?.email}
                className="w-full py-3 rounded-xl bg-[#183B3A] hover:bg-[#245451] dark:bg-[#0F766E] dark:hover:bg-[#16845B] text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-md transition-all active:scale-95 disabled:opacity-50"
              >
                {resetLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Mengirim Kode OTP ke Email...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 text-[#D9A441]" />
                    <span>Request Reset Password (Kirim OTP Email)</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <form onSubmit={handleConfirmResetPassword} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1">
                  Kode OTP 6-Digit (Dari Email) *
                </label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full py-2.5 bg-[#F8F7F2] dark:bg-[#223B35] border-2 border-[#0F766E]/40 dark:border-[#355047] rounded-xl text-center text-lg font-mono font-bold tracking-[0.4em] text-[#0F766E] dark:text-[#8DD6BB] focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1">
                  Password Baru *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#718078]">
                    <Lock className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-9 pr-9 py-2 bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#718078] hover:text-[#27332F] dark:hover:text-[#F1F5F2]"
                  >
                    {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1">
                  Ulangi Password Baru *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#718078]">
                    <Lock className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi password baru"
                    className="w-full pl-9 pr-3 py-2 bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  disabled={cooldown > 0 || resetLoading}
                  onClick={handleRequestResetOTP}
                  className="text-xs font-semibold text-[#0F766E] dark:text-[#8DD6BB] hover:underline disabled:text-[#718078]"
                >
                  {cooldown > 0 ? `Kirim Ulang OTP (${cooldown}s)` : 'Kirim Ulang OTP'}
                </button>

                <button
                  type="submit"
                  disabled={resetLoading || otpCode.length < 6}
                  className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs shadow-md transition-all active:scale-95 disabled:opacity-50"
                >
                  {resetLoading ? 'Memproses...' : 'Simpan Password Baru'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileManager;
