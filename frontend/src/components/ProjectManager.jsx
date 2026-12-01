import React, { useState, useMemo, useEffect } from 'react';
import {
  FolderKanban,
  FolderOpen,
  Plus,
  Edit2,
  Trash2,
  X,
  Search,
  CheckCircle2,
  Clock,
  Calendar,
  PauseCircle,
  ChevronDown,
  ChevronRight,
  MapPin,
  Layers,
  User,
  Save,
  FolderPlus,
  Printer,
  Box,
  Check,
  Link2,
  Unlink,
} from 'lucide-react';
import {
  createProject,
  updateProject,
  deleteProject,
  getProjectGroups,
  assignSitesToProject,
  removeSiteFromProject,
  assignAssetsToProject,
  removeAssetFromProject,
  getAssets,
} from '../api';
import ProjectCompletionModal from './ProjectCompletionModal';

export const DEFAULT_PROJECT_GROUPS = [
  'Instalasi Baru',
  'Migrasi & Upgrade',
  'Ekspansi Jaringan',
  'Maintenance & Perbaikan',
  'Managed Service',
  'Corporate Rollout',
  'Umum',
];

export const PROJECT_STATUSES = ['Dikerjakan', 'Selesai', 'Perencanaan', 'Ditunda'];

const formatShortDate = (dateStr) => {
  if (!dateStr) return null;
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
};

export const ProjectStatusBadge = ({ status }) => {
  if (status === 'Selesai') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DDF3EC] text-[#16845B] border border-[#BBE5D7] dark:bg-[#31584C]/50 dark:text-[#8DD6BB] dark:border-[#355047] shrink-0">
        <CheckCircle2 className="w-3 h-3 mr-1" />
        Selesai
      </span>
    );
  }
  if (status === 'Dikerjakan') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E8EFF6] text-[#527DA8] border border-[#CADCEB] dark:bg-[#223B35] dark:text-[#8DD6BB] dark:border-[#355047] shrink-0">
        <Clock className="w-3 h-3 mr-1 animate-pulse" />
        Dikerjakan
      </span>
    );
  }
  if (status === 'Perencanaan') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FDF6E9] text-[#C58B32] border border-[#F5E2BE] dark:bg-[#D9A441]/15 dark:text-[#D9A441] dark:border-[#D9A441]/30 shrink-0">
        <Calendar className="w-3 h-3 mr-1" />
        Perencanaan
      </span>
    );
  }
  if (status === 'Ditunda') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FDF0F0] text-[#C94B4B] border border-[#F8D2D2] dark:bg-[#C94B4B]/20 dark:text-[#FFA4A4] dark:border-[#C94B4B]/40 shrink-0">
        <PauseCircle className="w-3 h-3 mr-1" />
        Ditunda
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F8F7F2] text-[#718078] border border-[#E4E5DC] dark:bg-[#223B35] dark:text-[#B8CCC3] dark:border-[#355047] shrink-0">
      {status || 'Dikerjakan'}
    </span>
  );
};

// Helper to gather unique sites for a project
const getProjectSitesList = (proj, allSites = []) => {
  if (!proj) return [];
  const map = new Map();
  if (proj.site) map.set(proj.site.id, proj.site);
  (proj.sites || []).forEach((s) => map.set(s.id, s));
  if (proj.site_id && !map.has(proj.site_id)) {
    const found = allSites.find((s) => s.id === proj.site_id);
    if (found) map.set(found.id, found);
  }
  return Array.from(map.values());
};

export const ProjectFormModal = ({
  isOpen,
  onClose,
  project = null,
  defaultSiteId = '',
  sites = [],
  branches = [],
  existingGroups = [],
  onSaveSuccess,
}) => {
  const [formData, setFormData] = useState({
    branch_id: '',
    site_ids: [],
    project_code: '',
    name: '',
    project_group: 'Instalasi Baru',
    status: 'Dikerjakan',
    start_date: '',
    end_date: '',
    pic_name: '',
    description: '',
  });
  const [siteSearch, setSiteSearch] = useState('');
  const [groupOptions, setGroupOptions] = useState(DEFAULT_PROJECT_GROUPS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      getProjectGroups()
        .then((res) => {
          if (Array.isArray(res) && res.length > 0) {
            setGroupOptions(Array.from(new Set([...res, ...existingGroups, ...DEFAULT_PROJECT_GROUPS])));
          }
        })
        .catch(() => {
          setGroupOptions(Array.from(new Set([...existingGroups, ...DEFAULT_PROJECT_GROUPS])));
        });
    }
  }, [isOpen, existingGroups]);

  useEffect(() => {
    if (project) {
      const existingSiteIds = getProjectSitesList(project, sites).map((s) => String(s.id));
      setFormData({
        branch_id: project.branch_id ? String(project.branch_id) : '',
        site_ids: existingSiteIds,
        project_code: project.project_code || '',
        name: project.name || '',
        project_group: project.project_group || 'Umum',
        status: project.status || 'Dikerjakan',
        start_date: project.start_date || '',
        end_date: project.end_date || '',
        pic_name: project.pic_name || '',
        description: project.description || '',
      });
    } else {
      const initSites = defaultSiteId ? [String(defaultSiteId)] : [];
      const initSiteObj = defaultSiteId ? sites.find((s) => String(s.id) === String(defaultSiteId)) : null;
      setFormData({
        branch_id: initSiteObj?.branch_id ? String(initSiteObj.branch_id) : '',
        site_ids: initSites,
        project_code: '',
        name: '',
        project_group: 'Instalasi Baru',
        status: 'Dikerjakan',
        start_date: '',
        end_date: '',
        pic_name: '',
        description: '',
      });
    }
    setSiteSearch('');
    setError('');
  }, [project, defaultSiteId, isOpen, sites]);

  if (!isOpen) return null;

  const filteredModalSites = sites.filter((s) => {
    if (formData.branch_id && String(s.branch_id) !== String(formData.branch_id)) return false;
    if (!siteSearch.trim()) return true;
    const q = siteSearch.toLowerCase().trim();
    return (
      s.partner_name?.toLowerCase().includes(q) ||
      s.site_name?.toLowerCase().includes(q) ||
      s.address?.toLowerCase().includes(q) ||
      s.branch?.name?.toLowerCase().includes(q)
    );
  });

  const toggleSiteSelection = (siteIdStr) => {
    setFormData((prev) => {
      const exists = prev.site_ids.includes(siteIdStr);
      return {
        ...prev,
        site_ids: exists ? prev.site_ids.filter((id) => id !== siteIdStr) : [...prev.site_ids, siteIdStr],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Nama Project wajib diisi.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const numericSiteIds = formData.site_ids.map((id) => parseInt(id, 10)).filter((n) => !isNaN(n) && n > 0);
      const payload = {
        branch_id: formData.branch_id ? parseInt(formData.branch_id, 10) : null,
        site_id: numericSiteIds.length > 0 ? numericSiteIds[0] : null,
        site_ids: numericSiteIds,
        project_code: formData.project_code.trim(),
        name: formData.name.trim(),
        project_group: (formData.project_group || 'Umum').trim(),
        status: formData.status || 'Dikerjakan',
        start_date: formData.start_date,
        end_date: formData.end_date,
        pic_name: formData.pic_name.trim(),
        description: formData.description.trim(),
      };
      if (project) {
        await updateProject(project.id, payload);
      } else {
        await createProject(payload);
      }
      if (onSaveSuccess) onSaveSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menyimpan data project.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#142522]/75 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#F8F7F2] dark:bg-[#142522] border-b border-[#E4E5DC] dark:border-[#355047] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-[#DDF3EC] dark:bg-[#31584C] text-[#0F766E] dark:text-[#8DD6BB] border border-[#BBE5D7] dark:border-[#355047]">
              <FolderPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#27332F] dark:text-[#F1F5F2]">
                {project ? `Edit Project: ${project.name}` : 'Buat Folder Project Baru'}
              </h3>
              <p className="text-[11px] text-[#718078] dark:text-[#829A8F] mt-0.5">
                Bisa dibuat sebagai folder project terlebih dahulu atau langsung pilih beberapa site sekaligus.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#718078] dark:text-[#829A8F] hover:text-[#27332F] dark:hover:text-[#F1F5F2] hover:bg-[#EAE7DC] dark:hover:bg-[#2B4840] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-[#FDF0F0] dark:bg-[#C94B4B]/20 border border-[#F8D2D2] dark:border-[#C94B4B]/40 text-[#C94B4B] dark:text-[#FFA4A4] text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Project Name */}
            <div>
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                Nama Project / Pekerjaan *
              </label>
              <input
                type="text"
                required
                placeholder="misal: INSTALLASI STARLINK / FTTH Sekolah"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3.5 py-2.5 text-xs text-[#27332F] dark:text-[#F1F5F2] placeholder-[#718078] dark:placeholder-[#829A8F] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            {/* Project Code */}
            <div>
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                Kode Project <span className="font-normal text-[#718078]">(opsional)</span>
              </label>
              <input
                type="text"
                placeholder="misal: PRJ-KTB-STR-0026"
                value={formData.project_code}
                onChange={(e) => setFormData({ ...formData, project_code: e.target.value })}
                className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3.5 py-2.5 text-xs font-mono text-[#27332F] dark:text-[#F1F5F2] placeholder-[#718078] dark:placeholder-[#829A8F] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            {/* Project Group (Kelompok) */}
            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                Kelompok / Kategori Project *
              </label>
              <input
                type="text"
                required
                placeholder="Ketik atau pilih kelompok (misal: Instalasi Baru, Upgrade Backbone, Batch Q4)..."
                value={formData.project_group}
                onChange={(e) => setFormData({ ...formData, project_group: e.target.value })}
                className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3.5 py-2.5 text-xs text-[#27332F] dark:text-[#F1F5F2] placeholder-[#718078] dark:placeholder-[#829A8F] focus:border-[#0F766E] focus:outline-none mb-2"
              />
              <div className="flex flex-wrap gap-1.5">
                {groupOptions.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, project_group: grp }))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all border ${
                      formData.project_group === grp
                        ? 'bg-[#0F766E] text-white border-[#0F766E] shadow-sm'
                        : 'bg-[#F8F7F2] dark:bg-[#223B35] text-[#718078] dark:text-[#B8CCC3] border-[#E4E5DC] dark:border-[#355047] hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-[#8DD6BB]'
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                Status Pengerjaan *
              </label>
              <select
                required
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3.5 py-2.5 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
              >
                <option value="Dikerjakan">🔧 Dikerjakan (Sedang Berjalan)</option>
                <option value="Selesai">✅ Selesai (Sudah Dikerjakan)</option>
                <option value="Perencanaan">📅 Perencanaan</option>
                <option value="Ditunda">⏸️ Ditunda</option>
              </select>
            </div>

            {/* PIC */}
            <div>
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                PIC / Penanggung Jawab
              </label>
              <input
                type="text"
                placeholder="misal: Tim NOC / MAS II"
                value={formData.pic_name}
                onChange={(e) => setFormData({ ...formData, pic_name: e.target.value })}
                className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3.5 py-2.5 text-xs text-[#27332F] dark:text-[#F1F5F2] placeholder-[#718078] dark:placeholder-[#829A8F] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            {/* Dates */}
            <div>
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                Tanggal Mulai
              </label>
              <input
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3.5 py-2 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                Tanggal Selesai / Target
              </label>
              <input
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3.5 py-2 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            {/* Branch Scope & Multi-Site Selector (Optional) */}
            <div className="md:col-span-2 p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-[#142522]/80 border border-[#E4E5DC] dark:border-[#355047] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-bold text-[#27332F] dark:text-[#F1F5F2] block">
                    Site Cakupan Project <span className="font-normal text-[#718078]">(opsional • bisa pilih 0, 1, atau banyak site)</span>
                  </label>
                  <p className="text-[10px] text-[#718078] dark:text-[#829A8F]">
                    Kosongkan jika baru berupa folder project berjalan, atau centang site-site yang masuk ke project ini.
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#DDF3EC] text-[#0F766E] dark:bg-[#31584C] dark:text-[#8DD6BB]">
                  {formData.site_ids.length} Site Dipilih
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={formData.branch_id}
                  onChange={(e) => setFormData({ ...formData, branch_id: e.target.value })}
                  className="bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2.5 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
                >
                  <option value="">Semua Cabang (Filter Cabang)</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
                  ))}
                </select>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#718078] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={siteSearch}
                    onChange={(e) => setSiteSearch(e.target.value)}
                    placeholder="Cari nama site / mitra..."
                    className="w-full bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {filteredModalSites.length === 0 ? (
                  <p className="text-[11px] text-[#718078] italic p-2">Tidak ada site ditemukan.</p>
                ) : (
                  filteredModalSites.map((s) => {
                    const checked = formData.site_ids.includes(String(s.id));
                    const bName = s.branch?.code || branches.find((b) => b.id === s.branch_id)?.code || '';
                    return (
                      <label
                        key={s.id}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border cursor-pointer text-xs transition-colors ${
                          checked
                            ? 'bg-[#DDF3EC] border-[#BBE5D7] text-[#0F766E] dark:bg-[#31584C] dark:border-[#8DD6BB]/40 dark:text-[#F1F5F2] font-semibold'
                            : 'bg-white dark:bg-[#1D332E] border-[#E4E5DC] dark:border-[#355047] text-[#27332F] dark:text-[#B8CCC3] hover:bg-[#F4F2EB] dark:hover:bg-[#2B4840]'
                        }`}
                      >
                        <div className="flex items-center space-x-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSiteSelection(String(s.id))}
                            className="w-3.5 h-3.5 accent-[#0F766E] rounded"
                          />
                          <span className="truncate">{s.partner_name} — {s.site_name}</span>
                        </div>
                        {bName && (
                          <span className="text-[10px] font-mono text-[#718078] dark:text-[#829A8F] ml-2 shrink-0">{bName}</span>
                        )}
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            {/* Description */}
            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                Deskripsi / Catatan Pekerjaan
              </label>
              <textarea
                rows="2"
                placeholder="Ringkasan lingkup pekerjaan, kebutuhan daerah pelosok / sekolah, atau catatan BAST..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3.5 py-2.5 text-xs text-[#27332F] dark:text-[#F1F5F2] placeholder-[#718078] dark:placeholder-[#829A8F] focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end space-x-2.5 pt-3 border-t border-[#E4E5DC] dark:border-[#355047]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#F4F2EB] hover:bg-[#EAE7DC] text-[#27332F] dark:bg-[#223B35] dark:hover:bg-[#2B4840] dark:text-[#B8CCC3] text-xs font-semibold transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-[#0F766E]/20 active:scale-95 transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{loading ? 'Menyimpan...' : project ? 'Simpan Perubahan' : 'Buat Folder Project'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Workspace Modal when opening a Project Folder (Manage Multi-Sites, Assign Existing Assets, Input New Assets, Print Completion Form)
const ProjectFolderWorkspaceModal = ({
  isOpen,
  onClose,
  project,
  sites = [],
  branches = [],
  isAuditor = false,
  onOpenAssetModal,
  onOpenCompletionModal,
  onRefresh,
}) => {
  const [activeSection, setActiveSection] = useState('sites'); // 'sites' | 'assets'
  const [showAssignSites, setShowAssignSites] = useState(false);
  const [siteSearch, setSiteSearch] = useState('');
  const [pickedSiteIds, setPickedSiteIds] = useState([]);

  const [showAssignAssets, setShowAssignAssets] = useState(false);
  const [candidateAssets, setCandidateAssets] = useState([]);
  const [assetSearch, setAssetSearch] = useState('');
  const [pickedAssetIds, setPickedAssetIds] = useState([]);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const projectSites = useMemo(() => getProjectSitesList(project, sites), [project, sites]);
  const projectAssets = useMemo(() => project?.assets || [], [project]);
  const totalUnits = useMemo(
    () => projectAssets.reduce((sum, a) => sum + (Number(a.unit_count) || 1), 0),
    [projectAssets]
  );

  useEffect(() => {
    if (showAssignAssets && project) {
      setLoadingAssets(true);
      getAssets({ limit: 100, q: assetSearch })
        .then((res) => {
          const list = Array.isArray(res?.data) ? res.data : [];
          // Filter out assets already inside this project
          setCandidateAssets(list.filter((a) => String(a.project_id || '') !== String(project.id)));
        })
        .catch(() => setCandidateAssets([]))
        .finally(() => setLoadingAssets(false));
    }
  }, [showAssignAssets, assetSearch, project]);

  if (!isOpen || !project) return null;

  const existingSiteIdsSet = new Set(projectSites.map((s) => s.id));
  const unassignedSites = sites.filter((s) => {
    if (existingSiteIdsSet.has(s.id)) return false;
    if (!siteSearch.trim()) return true;
    const q = siteSearch.toLowerCase().trim();
    return (
      s.partner_name?.toLowerCase().includes(q) ||
      s.site_name?.toLowerCase().includes(q) ||
      s.branch?.name?.toLowerCase().includes(q)
    );
  });

  const handleAssignSites = async () => {
    if (pickedSiteIds.length === 0) return;
    setSubmitting(true);
    try {
      await assignSitesToProject(project.id, pickedSiteIds, 'add');
      setPickedSiteIds([]);
      setShowAssignSites(false);
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(err.response?.data?.error || 'Gagal menambahkan site ke project.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveSite = async (siteId) => {
    if (!window.confirm('Keluarkan site ini dari folder project? Data site & aset tetap aman.')) return;
    try {
      await removeSiteFromProject(project.id, siteId);
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(err.response?.data?.error || 'Gagal melepas site.');
    }
  };

  const handleAssignAssets = async () => {
    if (pickedAssetIds.length === 0) return;
    setSubmitting(true);
    try {
      await assignAssetsToProject(project.id, pickedAssetIds);
      setPickedAssetIds([]);
      setShowAssignAssets(false);
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(err.response?.data?.error || 'Gagal mengelompokkan aset ke project.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveAsset = async (assetId) => {
    if (!window.confirm('Lepas perangkat ini dari folder project? Perangkat tetap tersimpan di Master Aset.')) return;
    try {
      await removeAssetFromProject(project.id, assetId);
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(err.response?.data?.error || 'Gagal melepas perangkat.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#142522]/75 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#183B3A] text-white border-b-2 border-[#D9A441] flex flex-wrap items-start justify-between gap-3 shrink-0">
          <div className="flex items-start space-x-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-[#245451] text-[#D9A441] border border-[#D9A441]/40 shrink-0">
              <FolderOpen className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {project.project_code && (
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#D9A441]/20 text-[#D9A441] border border-[#D9A441]/40">
                    {project.project_code}
                  </span>
                )}
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/10 text-[#DDF3EC]">
                  {project.project_group || 'Umum'}
                </span>
                <ProjectStatusBadge status={project.status} />
              </div>
              <h3 className="text-base sm:text-lg font-black tracking-tight text-white mt-1">
                {project.name}
              </h3>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#A8D3C8] mt-1">
                <span className="inline-flex items-center space-x-1">
                  <Calendar className="w-3.5 h-3.5 text-[#D9A441]" />
                  <span>
                    Mulai: <strong className="text-white">{formatShortDate(project.start_date) || 'Belum diisi'}</strong> • Selesai: <strong className="text-white">{formatShortDate(project.end_date) || 'Belum diisi'}</strong>
                  </span>
                </span>
                {project.pic_name && (
                  <span className="inline-flex items-center space-x-1">
                    <User className="w-3.5 h-3.5 text-[#8DD6BB]" />
                    <span>PIC: <strong className="text-white">{project.pic_name}</strong></span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenCompletionModal(project)}
              className="px-3 py-1.5 rounded-xl bg-[#D9A441] hover:bg-[#c69335] text-[#183B3A] font-extrabold text-xs flex items-center space-x-1.5 shadow-sm transition-all active:scale-95"
              title="Cetak Formulir Penyelesaian Project (PDF)"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Penyelesaian</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#A8D3C8] hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Folder Tabs */}
        <div className="px-5 pt-3 bg-[#F8F7F2] dark:bg-[#142522] border-b border-[#E4E5DC] dark:border-[#355047] flex items-center justify-between flex-wrap gap-2 shrink-0">
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setActiveSection('sites')}
              className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors flex items-center space-x-1.5 ${
                activeSection === 'sites'
                  ? 'border-[#0F766E] text-[#0F766E] dark:border-[#8DD6BB] dark:text-[#8DD6BB]'
                  : 'border-transparent text-[#718078] dark:text-[#829A8F] hover:text-[#27332F] dark:hover:text-[#F1F5F2]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Site dalam Project ({projectSites.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('assets')}
              className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors flex items-center space-x-1.5 ${
                activeSection === 'assets'
                  ? 'border-[#0F766E] text-[#0F766E] dark:border-[#8DD6BB] dark:text-[#8DD6BB]'
                  : 'border-transparent text-[#718078] dark:text-[#829A8F] hover:text-[#27332F] dark:hover:text-[#F1F5F2]'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>Barang / Aset Terpasang ({projectAssets.length} Rekord • {totalUnits} Unit)</span>
            </button>
          </div>
        </div>

        {/* Workspace Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {project.description && (
            <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-[#223B35] border-l-4 border-[#0F766E] text-xs text-[#27332F] dark:text-[#B8CCC3]">
              {project.description}
            </div>
          )}

          {/* TAB 1: SITES IN THIS PROJECT */}
          {activeSection === 'sites' && (
            <div className="space-y-3">
              {!isAuditor && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[#718078] dark:text-[#829A8F]">
                    Kelompokkan site-site yang sudah ada ke dalam folder project ini agar terstruktur rapi.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAssignSites(!showAssignSites)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>{showAssignSites ? 'Tutup Pemilih Site' : '+ Masukkan Site yang Sudah Ada'}</span>
                  </button>
                </div>
              )}

              {/* Inline Site Picker */}
              {showAssignSites && (
                <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-[#142522] border border-[#0F766E]/40 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F766E] dark:text-[#8DD6BB]">
                      Pilih Site Existing untuk Dimasukkan ke "{project.name}":
                    </span>
                    <span className="text-[11px] font-bold text-[#27332F] dark:text-[#F1F5F2]">
                      {pickedSiteIds.length} dipilih
                    </span>
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#718078] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={siteSearch}
                      onChange={(e) => setSiteSearch(e.target.value)}
                      placeholder="Cari site atau mitra..."
                      className="w-full bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1">
                    {unassignedSites.length === 0 ? (
                      <p className="text-xs text-[#718078] italic p-2">Semua site yang cocok sudah masuk atau tidak ditemukan.</p>
                    ) : (
                      unassignedSites.map((s) => {
                        const checked = pickedSiteIds.includes(s.id);
                        return (
                          <label
                            key={s.id}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-lg border cursor-pointer text-xs ${
                              checked
                                ? 'bg-[#DDF3EC] border-[#BBE5D7] text-[#0F766E] dark:bg-[#31584C] dark:text-[#F1F5F2] font-semibold'
                                : 'bg-white dark:bg-[#1D332E] border-[#E4E5DC] dark:border-[#355047] text-[#27332F] dark:text-[#B8CCC3]'
                            }`}
                          >
                            <div className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setPickedSiteIds((prev) =>
                                    prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]
                                  )
                                }
                                className="accent-[#0F766E]"
                              />
                              <span>{s.partner_name} — {s.site_name}</span>
                            </div>
                            <span className="text-[10px] text-[#718078] dark:text-[#829A8F]">{s.branch?.code || ''}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                  <div className="flex justify-end space-x-2">
                    <button
                      type="button"
                      disabled={pickedSiteIds.length === 0 || submitting}
                      onClick={handleAssignSites}
                      className="px-4 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs disabled:opacity-50"
                    >
                      {submitting ? 'Menyimpan...' : `Tambahkan ${pickedSiteIds.length} Site`}
                    </button>
                  </div>
                </div>
              )}

              {/* Site Cards List */}
              {projectSites.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-[#E4E5DC] dark:border-[#355047] text-xs text-[#718078] dark:text-[#829A8F]">
                  Folder project ini belum memiliki daftar site. Klik "+ Masukkan Site yang Sudah Ada" untuk menambahkan site ke project ini.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {projectSites.map((s) => {
                    const bObj = s.branch || branches.find((b) => b.id === s.branch_id);
                    const assetsInSite = projectAssets.filter((a) => a.site_id === s.id);
                    return (
                      <div
                        key={s.id}
                        className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center space-x-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#8DD6BB] shrink-0" />
                            <span className="text-xs font-bold text-[#27332F] dark:text-[#F1F5F2] truncate">
                              {s.partner_name} — {s.site_name}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#718078] dark:text-[#829A8F] mt-0.5 truncate">
                            {bObj ? `${bObj.name} (${bObj.code})` : ''} {s.address ? `• ${s.address}` : ''}
                          </div>
                          <div className="mt-1.5 flex items-center space-x-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-white dark:bg-[#172A27] border border-[#E4E5DC] dark:border-[#355047] text-[#0F766E] dark:text-[#8DD6BB]">
                              {assetsInSite.length} Rekord Barang di Project
                            </span>
                          </div>
                        </div>

                        {!isAuditor && (
                          <div className="flex items-center space-x-1 shrink-0">
                            {onOpenAssetModal && (
                              <button
                                type="button"
                                onClick={() => onOpenAssetModal(null, String(s.id), String(project.id))}
                                className="px-2 py-1 rounded-lg bg-[#DDF3EC] hover:bg-[#BBE5D7] text-[#0F766E] dark:bg-[#31584C] dark:text-[#8DD6BB] text-[10px] font-bold"
                                title="Input barang baru di site & project ini"
                              >
                                + Barang
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveSite(s.id)}
                              className="p-1 rounded-lg text-[#718078] hover:text-[#C94B4B] hover:bg-[#FDF0F0] dark:hover:bg-[#2B4840]"
                              title="Lepas site dari project"
                            >
                              <Unlink className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ASSETS / BARANG IN THIS PROJECT */}
          {activeSection === 'assets' && (
            <div className="space-y-3">
              {!isAuditor && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[#718078] dark:text-[#829A8F]">
                    Input barang baru langsung ke project ini atau kelompokkan aset yang sudah ada di database.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAssignAssets(!showAssignAssets)}
                      className="px-3 py-1.5 rounded-xl bg-[#F8F7F2] hover:bg-[#EAE7DC] text-[#0F766E] border border-[#BBE5D7] dark:bg-[#223B35] dark:hover:bg-[#2B4840] dark:text-[#8DD6BB] dark:border-[#355047] font-bold text-xs flex items-center space-x-1.5 transition-all"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{showAssignAssets ? 'Tutup Pemilih Barang' : 'Kelompokkan Barang Existing'}</span>
                    </button>
                    {onOpenAssetModal && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenAssetModal(
                            null,
                            projectSites[0]?.id ? String(projectSites[0].id) : '',
                            String(project.id)
                          )
                        }
                        className="px-3.5 py-1.5 rounded-xl bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Input Barang Baru</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Inline Existing Assets Picker */}
              {showAssignAssets && (
                <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-[#142522] border border-[#0F766E]/40 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F766E] dark:text-[#8DD6BB]">
                      Pilih Perangkat/Barang yang Sudah Ada untuk Dikelompokkan ke "{project.name}":
                    </span>
                    <span className="text-[11px] font-bold text-[#27332F] dark:text-[#F1F5F2]">
                      {pickedAssetIds.length} dipilih
                    </span>
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#718078] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={assetSearch}
                      onChange={(e) => setAssetSearch(e.target.value)}
                      placeholder="Cari merek, model, SN, atau nama site..."
                      className="w-full bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {loadingAssets ? (
                      <p className="text-xs text-[#718078] p-2">Memuat daftar perangkat...</p>
                    ) : candidateAssets.length === 0 ? (
                      <p className="text-xs text-[#718078] italic p-2">Tidak ada perangkat yang cocok ditemukan.</p>
                    ) : (
                      candidateAssets.map((a) => {
                        const checked = pickedAssetIds.includes(a.id);
                        return (
                          <label
                            key={a.id}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-lg border cursor-pointer text-xs ${
                              checked
                                ? 'bg-[#DDF3EC] border-[#BBE5D7] text-[#0F766E] dark:bg-[#31584C] dark:text-[#F1F5F2] font-semibold'
                                : 'bg-white dark:bg-[#1D332E] border-[#E4E5DC] dark:border-[#355047] text-[#27332F] dark:text-[#B8CCC3]'
                            }`}
                          >
                            <div className="flex items-center space-x-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setPickedAssetIds((prev) =>
                                    prev.includes(a.id) ? prev.filter((x) => x !== a.id) : [...prev, a.id]
                                  )
                                }
                                className="accent-[#0F766E]"
                              />
                              <div className="min-w-0">
                                <div className="truncate font-semibold">
                                  {a.brand} {a.model} <span className="font-mono text-[10px] opacity-75">({a.unit_count} unit)</span>
                                </div>
                                <div className="text-[10px] text-[#718078] dark:text-[#829A8F] truncate">
                                  {a.site?.partner_name} - {a.site?.site_name} • SN: {a.serial_number}
                                </div>
                              </div>
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={pickedAssetIds.length === 0 || submitting}
                      onClick={handleAssignAssets}
                      className="px-4 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs disabled:opacity-50"
                    >
                      {submitting ? 'Mengelompokkan...' : `Kelompokkan ${pickedAssetIds.length} Barang`}
                    </button>
                  </div>
                </div>
              )}

              {/* Project Assets Table */}
              {projectAssets.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-[#E4E5DC] dark:border-[#355047] text-xs text-[#718078] dark:text-[#829A8F]">
                  Belum ada barang/perangkat di dalam folder project ini. Klik "Input Barang Baru" atau "Kelompokkan Barang Existing".
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#E4E5DC] dark:border-[#355047]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8F7F2] dark:bg-[#142522] text-[#718078] dark:text-[#829A8F] uppercase text-[10px] border-b border-[#E4E5DC] dark:border-[#355047]">
                      <tr>
                        <th className="py-2.5 px-3">Perangkat & Serial Number</th>
                        <th className="py-2.5 px-3">Kategori</th>
                        <th className="py-2.5 px-3">Lokasi Site</th>
                        <th className="py-2.5 px-3 text-center">Jumlah</th>
                        <th className="py-2.5 px-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E5DC]/70 dark:divide-[#355047]/60 bg-white dark:bg-[#1D332E]">
                      {projectAssets.map((a) => (
                        <tr key={a.id} className="hover:bg-[#F8F7F2] dark:hover:bg-[#2B4840]/40">
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-[#27332F] dark:text-[#F1F5F2]">{a.brand} {a.model}</div>
                            <div className="text-[10px] font-mono text-[#0F766E] dark:text-[#8DD6BB] truncate max-w-xs">
                              SN: {a.serial_number}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-[#718078] dark:text-[#B8CCC3]">
                            {a.category?.name || '-'}
                          </td>
                          <td className="py-2.5 px-3 text-[#27332F] dark:text-[#F1F5F2]">
                            {a.site ? `${a.site.partner_name} — ${a.site.site_name}` : '-'}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold">
                            {a.unit_count || 1} Unit
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {!isAuditor && (
                              <button
                                type="button"
                                onClick={() => handleRemoveAsset(a.id)}
                                className="p-1 rounded-lg text-[#718078] hover:text-[#C94B4B] hover:bg-[#FDF0F0] dark:hover:bg-[#2B4840]"
                                title="Lepas dari folder project"
                              >
                                <Unlink className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ProjectManager = ({
  projects = [],
  sites = [],
  branches = [],
  selectedBranch = '',
  setSelectedBranch,
  user,
  onOpenProjectModal,
  onOpenAssetModal,
  onRefresh,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSiteFilter, setSelectedSiteFilter] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('');
  const [groupBy, setGroupBy] = useState('project_group'); // 'project_group' | 'site' | 'branch' | 'status' | 'none'
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [updatingId, setUpdatingId] = useState(null);

  // Active Folder Workspace & Completion Print Modal
  const [workspaceProjectId, setWorkspaceProjectId] = useState(null);
  const [printProjectId, setPrintProjectId] = useState(null);

  const activeWorkspaceProject = useMemo(
    () => projects.find((p) => p.id === workspaceProjectId) || null,
    [projects, workspaceProjectId]
  );
  const activePrintProject = useMemo(
    () => projects.find((p) => p.id === printProjectId) || null,
    [projects, printProjectId]
  );

  const isAuditor = user?.role === 'Auditor';
  const isBranchAdmin = user?.role === 'Branch Admin';
  const isBranchScoped =
    isBranchAdmin ||
    (user?.role !== 'Super Admin' &&
      user?.role !== 'Super User' &&
      user?.username !== 'admin' &&
      Boolean(user?.branch_id));

  const availableSites = useMemo(() => {
    if (!selectedBranch) return sites;
    return sites.filter((s) => String(s.branch_id) === String(selectedBranch));
  }, [sites, selectedBranch]);

  // Filtered projects
  const filteredProjects = useMemo(() => {
    return (projects || []).filter((p) => {
      const pSites = getProjectSitesList(p, sites);
      if (selectedBranch) {
        const matchBranch =
          String(p.branch_id || '') === String(selectedBranch) ||
          pSites.some((s) => String(s.branch_id) === String(selectedBranch));
        if (!matchBranch) return false;
      }
      if (selectedSiteFilter) {
        const matchSite =
          String(p.site_id || '') === String(selectedSiteFilter) ||
          pSites.some((s) => String(s.id) === String(selectedSiteFilter));
        if (!matchSite) return false;
      }
      if (selectedStatusFilter && p.status !== selectedStatusFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = p.name?.toLowerCase().includes(q);
        const matchCode = p.project_code?.toLowerCase().includes(q);
        const matchGroup = p.project_group?.toLowerCase().includes(q);
        const matchPIC = p.pic_name?.toLowerCase().includes(q);
        const matchDesc = p.description?.toLowerCase().includes(q);
        const matchSites = pSites.some(
          (s) =>
            s.site_name?.toLowerCase().includes(q) ||
            s.partner_name?.toLowerCase().includes(q) ||
            s.branch?.name?.toLowerCase().includes(q)
        );
        if (!matchName && !matchCode && !matchGroup && !matchPIC && !matchDesc && !matchSites) {
          return false;
        }
      }
      return true;
    });
  }, [projects, sites, selectedBranch, selectedSiteFilter, selectedStatusFilter, searchQuery]);

  // Summary counts
  const summary = useMemo(() => {
    return {
      total: filteredProjects.length,
      completed: filteredProjects.filter((p) => p.status === 'Selesai').length,
      ongoing: filteredProjects.filter((p) => p.status === 'Dikerjakan').length,
      planned: filteredProjects.filter((p) => p.status === 'Perencanaan').length,
      paused: filteredProjects.filter((p) => p.status === 'Ditunda').length,
    };
  }, [filteredProjects]);

  // Grouped projects
  const groupedSections = useMemo(() => {
    if (groupBy === 'none') {
      return [{ key: 'all', title: 'Semua Daftar Project', subtitle: `${filteredProjects.length} Project`, items: filteredProjects }];
    }

    const map = new Map();
    filteredProjects.forEach((p) => {
      const pSites = getProjectSitesList(p, sites);
      let key = '';
      let title = '';
      let subtitle = '';

      if (groupBy === 'project_group') {
        title = (p.project_group || 'Umum').trim();
        key = title.toLowerCase();
        subtitle = 'Kelompok Pekerjaan';
      } else if (groupBy === 'site') {
        if (pSites.length === 0) {
          title = 'Folder Project (Belum Ditautkan Site)';
          key = 'site-none';
          subtitle = 'Folder Project Berjalan';
        } else {
          const siteObj = pSites[0];
          title = pSites.length > 1
            ? `${siteObj.partner_name} (+${pSites.length - 1} Site Lain)`
            : `${siteObj.partner_name} — ${siteObj.site_name}`;
          key = `site-${siteObj.id}-${pSites.length}`;
          subtitle = siteObj.branch?.name || '';
        }
      } else if (groupBy === 'branch') {
        const bId = p.branch_id || pSites[0]?.branch_id;
        const branchObj = p.branch || pSites[0]?.branch || branches.find((b) => b.id === bId);
        title = branchObj ? `${branchObj.name} (${branchObj.code})` : 'Nasional / Belum Pilih Cabang';
        key = `branch-${branchObj?.id || 0}`;
        subtitle = branchObj?.province || '';
      } else if (groupBy === 'status') {
        title = p.status || 'Dikerjakan';
        key = `status-${title}`;
        subtitle = 'Berdasarkan Status Pengerjaan';
      }

      if (!map.has(key)) {
        map.set(key, { key, title, subtitle, items: [] });
      }
      map.get(key).items.push(p);
    });

    return Array.from(map.values()).sort((a, b) => a.title.localeCompare(b.title));
  }, [filteredProjects, groupBy, sites, branches]);

  const toggleGroup = (key) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleQuickStatusChange = async (project, newStatus) => {
    if (isAuditor || project.status === newStatus) return;
    setUpdatingId(project.id);
    try {
      await updateProject(project.id, { ...project, status: newStatus });
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(err.response?.data?.error || 'Gagal memperbarui status project.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Hapus folder project "${project.name}"? Site dan perangkat di dalamnya tetap aman di database.`)) return;
    try {
      await deleteProject(project.id);
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(err.response?.data?.error || 'Gagal menghapus project.');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Main Container Header & Stats Strip */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-sm space-y-4 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#27332F] dark:text-[#F1F5F2] flex items-center space-x-2">
              <FolderKanban className="w-5 h-5 text-[#0F766E] dark:text-[#8DD6BB]" />
              <span>Daftar Folder & Pengelompokan Project</span>
            </h2>
            <p className="text-xs text-[#718078] dark:text-[#829A8F] mt-0.5">
              Kelola folder project, kelompokkan site dan barang existing ke dalamnya, pantau jadwal mulai–selesai, dan cetak formulir penyelesaian.
            </p>
          </div>

          {!isAuditor && (
            <button
              type="button"
              onClick={() => onOpenProjectModal(null, selectedSiteFilter || '')}
              className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs flex items-center space-x-1.5 transition-all shadow-md shadow-[#0F766E]/20 active:scale-95 shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Folder Project Baru</span>
            </button>
          )}
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047]">
            <div className="text-[10px] font-bold text-[#718078] dark:text-[#829A8F] uppercase">Total Project</div>
            <div className="text-xl font-black text-[#27332F] dark:text-[#F1F5F2] mt-0.5">{summary.total}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#DDF3EC] dark:bg-[#31584C]/50 border border-[#BBE5D7] dark:border-[#355047]">
            <div className="text-[10px] font-bold text-[#16845B] dark:text-[#8DD6BB] uppercase">Sudah Dikerjakan (Selesai)</div>
            <div className="text-xl font-black text-[#16845B] dark:text-[#8DD6BB] mt-0.5">{summary.completed}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#E8EFF6] dark:bg-[#223B35] border border-[#CADCEB] dark:border-[#355047]">
            <div className="text-[10px] font-bold text-[#527DA8] dark:text-[#8DD6BB] uppercase">Sedang Dikerjakan</div>
            <div className="text-xl font-black text-[#527DA8] dark:text-[#F1F5F2] mt-0.5">{summary.ongoing}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#FDF6E9] dark:bg-[#D9A441]/10 border border-[#F5E2BE] dark:border-[#D9A441]/30">
            <div className="text-[10px] font-bold text-[#C58B32] dark:text-[#D9A441] uppercase">Perencanaan</div>
            <div className="text-xl font-black text-[#C58B32] dark:text-[#D9A441] mt-0.5">{summary.planned}</div>
          </div>
          <div className="col-span-2 sm:col-span-1 p-3 rounded-xl bg-[#FDF0F0] dark:bg-[#C94B4B]/15 border border-[#F8D2D2] dark:border-[#C94B4B]/30">
            <div className="text-[10px] font-bold text-[#C94B4B] dark:text-[#FFA4A4] uppercase">Ditunda</div>
            <div className="text-xl font-black text-[#C94B4B] dark:text-[#FFA4A4] mt-0.5">{summary.paused}</div>
          </div>
        </div>

        {/* Filters & Grouping Toolbar */}
        <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-[#142522]/70 border border-[#E4E5DC] dark:border-[#355047] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#718078] dark:text-[#829A8F] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama project, kelompok, PIC, site..."
                className="w-full bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl pl-9 pr-8 py-2 text-xs text-[#27332F] dark:text-[#F1F5F2] placeholder-[#718078] dark:placeholder-[#829A8F] focus:border-[#0F766E] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-[#718078] hover:text-[#27332F] dark:hover:text-[#F1F5F2]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              disabled={isBranchScoped}
              value={selectedBranch}
              onChange={(e) => {
                setSelectedBranch(e.target.value);
                setSelectedSiteFilter('');
              }}
              className="bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3 py-2 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none disabled:opacity-70"
            >
              <option value="">Semua Cabang (Branch)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>

            <select
              value={selectedSiteFilter}
              onChange={(e) => setSelectedSiteFilter(e.target.value)}
              className="bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3 py-2 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
            >
              <option value="">Semua Site & Mitra</option>
              {availableSites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.partner_name} — {s.site_name}
                </option>
              ))}
            </select>

            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-xl px-3 py-2 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
            >
              <option value="">Semua Status</option>
              <option value="Selesai">✅ Selesai</option>
              <option value="Dikerjakan">🔧 Dikerjakan</option>
              <option value="Perencanaan">📅 Perencanaan</option>
              <option value="Ditunda">⏸️ Ditunda</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E4E5DC] dark:border-[#355047]">
            <span className="text-[11px] font-bold text-[#718078] dark:text-[#829A8F] mr-1 flex items-center space-x-1">
              <Layers className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#8DD6BB]" />
              <span>Kelompokkan Berdasarkan:</span>
            </span>
            {[
              { id: 'project_group', label: 'Kelompok Project' },
              { id: 'site', label: 'Site & Mitra' },
              { id: 'branch', label: 'Cabang (Branch)' },
              { id: 'status', label: 'Status Pengerjaan' },
              { id: 'none', label: 'Semua (Tanpa Grup)' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGroupBy(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all border ${
                  groupBy === opt.id
                    ? 'bg-[#183B3A] dark:bg-[#31584C] text-white border-[#183B3A] dark:border-[#8DD6BB]/40 shadow-sm'
                    : 'bg-white dark:bg-[#223B35] text-[#718078] dark:text-[#B8CCC3] border-[#E4E5DC] dark:border-[#355047] hover:text-[#27332F] dark:hover:text-[#F1F5F2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grouped Project Folders */}
      {groupedSections.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-sm">
          <FolderKanban className="w-10 h-10 text-[#718078] dark:text-[#829A8F] mx-auto mb-3 opacity-60" />
          <h3 className="text-sm font-bold text-[#27332F] dark:text-[#F1F5F2]">
            Belum Ada Daftar Project
          </h3>
          <p className="text-xs text-[#718078] dark:text-[#829A8F] mt-1">
            {searchQuery || selectedStatusFilter || selectedSiteFilter
              ? 'Tidak ada project yang cocok dengan filter saat ini.'
              : 'Klik "Buat Folder Project Baru" untuk mulai mengelola project, site, barang, dan mencetak formulir penyelesaian.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedSections.map((section) => {
            const isCollapsed = Boolean(collapsedGroups[section.key]);
            const doneCount = section.items.filter((i) => i.status === 'Selesai').length;
            const ongoingCount = section.items.filter((i) => i.status === 'Dikerjakan').length;

            return (
              <div
                key={section.key}
                className="rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-sm overflow-hidden"
              >
                {/* Group Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleGroup(section.key)}
                  className="w-full p-4 bg-[#F8F7F2] dark:bg-[#142522]/80 hover:bg-[#F4F2EB] dark:hover:bg-[#2B4840]/60 border-b border-[#E4E5DC] dark:border-[#355047] flex flex-wrap items-center justify-between gap-2 text-left transition-colors"
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-[#718078] dark:text-[#829A8F] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#0F766E] dark:text-[#8DD6BB] shrink-0" />
                    )}
                    <div className="p-1.5 rounded-lg bg-[#DDF3EC] dark:bg-[#31584C] text-[#0F766E] dark:text-[#8DD6BB] border border-[#BBE5D7] dark:border-[#355047] shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#27332F] dark:text-[#F1F5F2] truncate">
                        {section.title}
                      </h3>
                      {section.subtitle && (
                        <p className="text-[11px] text-[#718078] dark:text-[#829A8F] truncate">
                          {section.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DDF3EC] text-[#16845B] border border-[#BBE5D7] dark:bg-[#31584C]/50 dark:text-[#8DD6BB] dark:border-[#355047]">
                      {doneCount} Selesai
                    </span>
                    {ongoingCount > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E8EFF6] text-[#527DA8] border border-[#CADCEB] dark:bg-[#223B35] dark:text-[#8DD6BB] dark:border-[#355047]">
                        {ongoingCount} Berjalan
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white dark:bg-[#223B35] text-[#27332F] dark:text-[#F1F5F2] border border-[#E4E5DC] dark:border-[#355047]">
                      {section.items.length} Project
                    </span>
                  </div>
                </button>

                {/* Group Content Grid */}
                {!isCollapsed && (
                  <div className="p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {section.items.map((proj) => {
                      const pSites = getProjectSitesList(proj, sites);
                      const pAssets = proj.assets || [];
                      const totalUnits = pAssets.reduce((sum, a) => sum + (Number(a.unit_count) || 1), 0);

                      return (
                        <div
                          key={proj.id}
                          className="p-4 rounded-xl bg-[#F8F7F2]/75 dark:bg-[#223B35]/60 border border-[#E4E5DC] dark:border-[#355047] hover:border-[#0F766E]/60 dark:hover:border-[#8DD6BB]/50 transition-all flex flex-col justify-between space-y-3"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {proj.project_code && (
                                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-[#172A27] text-[#0F766E] dark:text-[#8DD6BB] border border-[#E4E5DC] dark:border-[#355047]">
                                      {proj.project_code}
                                    </span>
                                  )}
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FDF6E9] dark:bg-[#D9A441]/15 text-[#B08029] dark:text-[#D9A441] border border-[#F5E2BE] dark:border-[#D9A441]/30">
                                    {proj.project_group || 'Umum'}
                                  </span>
                                </div>
                                <h4
                                  onClick={() => setWorkspaceProjectId(proj.id)}
                                  className="text-xs sm:text-sm font-extrabold text-[#27332F] dark:text-[#F1F5F2] mt-1.5 leading-snug hover:text-[#0F766E] dark:hover:text-[#8DD6BB] cursor-pointer"
                                >
                                  {proj.name}
                                </h4>
                              </div>
                              <ProjectStatusBadge status={proj.status} />
                            </div>

                            {/* Prominent Timeline (Mulai - Selesai) */}
                            <div className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#172A27] border border-[#E4E5DC] dark:border-[#355047] flex flex-wrap items-center justify-between gap-1 text-[11px]">
                              <span className="inline-flex items-center space-x-1 text-[#718078] dark:text-[#829A8F]">
                                <Calendar className="w-3 h-3 text-[#0F766E] dark:text-[#8DD6BB]" />
                                <span>Mulai: <strong className="text-[#27332F] dark:text-[#F1F5F2]">{formatShortDate(proj.start_date) || '-'}</strong></span>
                              </span>
                              <span className="text-[#718078] dark:text-[#829A8F]">
                                Selesai: <strong className="text-[#0F766E] dark:text-[#8DD6BB]">{formatShortDate(proj.end_date) || '-'}</strong>
                              </span>
                            </div>

                            {/* Sites & Assets Summary Pills */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] text-[10px] font-bold text-[#27332F] dark:text-[#F1F5F2]">
                                <MapPin className="w-3 h-3 text-[#0F766E] dark:text-[#8DD6BB]" />
                                <span>{pSites.length > 0 ? `${pSites.length} Site` : 'Folder Project (0 Site)'}</span>
                              </span>
                              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] text-[10px] font-bold text-[#27332F] dark:text-[#F1F5F2]">
                                <Box className="w-3 h-3 text-[#D9A441]" />
                                <span>{pAssets.length} Barang ({totalUnits} Unit)</span>
                              </span>
                              {proj.pic_name && (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] text-[10px] text-[#718078] dark:text-[#B8CCC3]">
                                  <User className="w-3 h-3" />
                                  <span>{proj.pic_name}</span>
                                </span>
                              )}
                            </div>

                            {/* Preview first 2 site names */}
                            {pSites.length > 0 && (
                              <div className="text-[11px] text-[#718078] dark:text-[#B8CCC3] space-y-0.5">
                                {pSites.slice(0, 2).map((s) => (
                                  <div key={s.id} className="truncate">
                                    • <strong className="text-[#27332F] dark:text-[#F1F5F2]">{s.partner_name}</strong> — {s.site_name}
                                  </div>
                                ))}
                                {pSites.length > 2 && (
                                  <div className="text-[10px] font-semibold text-[#0F766E] dark:text-[#8DD6BB]">
                                    +{pSites.length - 2} site lainnya...
                                  </div>
                                )}
                              </div>
                            )}

                            {proj.description && (
                              <p className="text-[11px] text-[#718078] dark:text-[#B8CCC3] bg-white dark:bg-[#172A27]/80 p-2 rounded-lg border border-[#E4E5DC] dark:border-[#355047] line-clamp-2">
                                {proj.description}
                              </p>
                            )}
                          </div>

                          {/* Card Footer: Open Folder + Print + Status + Actions */}
                          <div className="pt-2.5 border-t border-[#E4E5DC] dark:border-[#355047] space-y-2">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setWorkspaceProjectId(proj.id)}
                                className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-[11px] flex items-center justify-center space-x-1.5 shadow-sm transition-all active:scale-95"
                              >
                                <FolderOpen className="w-3.5 h-3.5" />
                                <span>Buka Folder & Kelola Isi</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setPrintProjectId(proj.id)}
                                className="py-1.5 px-2.5 rounded-lg bg-[#FDF6E9] hover:bg-[#F5E2BE] text-[#B08029] border border-[#F5E2BE] dark:bg-[#D9A441]/15 dark:hover:bg-[#D9A441]/25 dark:text-[#D9A441] dark:border-[#D9A441]/30 font-bold text-[11px] flex items-center space-x-1 transition-all active:scale-95"
                                title="Cetak Formulir Penyelesaian Project"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Cetak</span>
                              </button>
                            </div>

                            {!isAuditor && (
                              <div className="flex items-center justify-between gap-2">
                                <select
                                  disabled={updatingId === proj.id}
                                  value={proj.status}
                                  onChange={(e) => handleQuickStatusChange(proj, e.target.value)}
                                  className="bg-white dark:bg-[#172A27] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2 py-1 text-[11px] font-semibold text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none cursor-pointer"
                                  title="Ubah status project dengan cepat"
                                >
                                  {PROJECT_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      Status: {st}
                                    </option>
                                  ))}
                                </select>

                                <div className="flex items-center space-x-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onOpenProjectModal(proj)}
                                    className="p-1.5 rounded-lg text-[#718078] hover:text-[#0F766E] dark:text-[#829A8F] dark:hover:text-[#8DD6BB] hover:bg-white dark:hover:bg-[#2B4840] transition-colors"
                                    title="Edit Info Project"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(proj)}
                                    className="p-1.5 rounded-lg text-[#718078] hover:text-[#C94B4B] dark:text-[#829A8F] dark:hover:text-[#FFA4A4] hover:bg-[#FDF0F0] dark:hover:bg-[#2B4840] transition-colors"
                                    title="Hapus Project"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Folder Workspace Modal */}
      <ProjectFolderWorkspaceModal
        isOpen={Boolean(activeWorkspaceProject)}
        onClose={() => setWorkspaceProjectId(null)}
        project={activeWorkspaceProject}
        sites={sites}
        branches={branches}
        isAuditor={isAuditor}
        onOpenAssetModal={onOpenAssetModal}
        onOpenCompletionModal={(proj) => setPrintProjectId(proj.id)}
        onRefresh={onRefresh}
      />

      {/* Printable Project Completion Form Modal */}
      <ProjectCompletionModal
        isOpen={Boolean(activePrintProject)}
        onClose={() => setPrintProjectId(null)}
        project={activePrintProject}
        sites={sites}
        branches={branches}
      />
    </div>
  );
};

export default ProjectManager;
