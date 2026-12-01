import React, { useState, useMemo, useEffect } from 'react';
import {
  FolderKanban,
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
  Building2,
  Layers,
  User,
  Save,
  FolderPlus,
} from 'lucide-react';
import { createProject, updateProject, deleteProject, getProjectGroups } from '../api';
import SearchableSelect from './SearchableSelect';

export const DEFAULT_PROJECT_GROUPS = [
  'Instalasi Baru',
  'Migrasi & Upgrade',
  'Ekspansi Jaringan',
  'Maintenance & Perbaikan',
  'Managed Service',
  'Corporate Rollout',
  'Umum',
];

export const PROJECT_STATUSES = ['Selesai', 'Dikerjakan', 'Perencanaan', 'Ditunda'];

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
      {status || 'Selesai'}
    </span>
  );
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
    site_id: '',
    project_code: '',
    name: '',
    project_group: 'Instalasi Baru',
    status: 'Selesai',
    start_date: '',
    end_date: '',
    pic_name: '',
    description: '',
  });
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
      setFormData({
        site_id: String(project.site_id || defaultSiteId || ''),
        project_code: project.project_code || '',
        name: project.name || '',
        project_group: project.project_group || 'Umum',
        status: project.status || 'Selesai',
        start_date: project.start_date || '',
        end_date: project.end_date || '',
        pic_name: project.pic_name || '',
        description: project.description || '',
      });
    } else {
      setFormData({
        site_id: String(defaultSiteId || (sites[0]?.id ? sites[0].id : '')),
        project_code: '',
        name: '',
        project_group: 'Instalasi Baru',
        status: 'Selesai',
        start_date: '',
        end_date: '',
        pic_name: '',
        description: '',
      });
    }
    setError('');
  }, [project, defaultSiteId, isOpen, sites]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.site_id) {
      setError('Silakan pilih Site & Mitra tujuan project.');
      return;
    }
    if (!formData.name.trim()) {
      setError('Nama Project wajib diisi.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const payload = {
        ...formData,
        site_id: parseInt(formData.site_id, 10),
        name: formData.name.trim(),
        project_group: (formData.project_group || 'Umum').trim(),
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
                {project ? `Edit Project: ${project.name}` : 'Tambah Daftar Project Baru'}
              </h3>
              <p className="text-[11px] text-[#718078] dark:text-[#829A8F] mt-0.5">
                Kelompokkan pekerjaan project ke dalam Site & Kategori Kelompok agar rapi dan terpantau.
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
            {/* Site Selector */}
            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                Lokasi Site & Mitra *
              </label>
              <SearchableSelect
                required
                value={formData.site_id}
                onChange={(val) => setFormData({ ...formData, site_id: val })}
                placeholder="Pilih Site & Mitra..."
                searchPlaceholder="Cari nama mitra, site, atau cabang..."
                options={sites.map((s) => {
                  const bName = s.branch?.name || branches.find((b) => String(b.id) === String(s.branch_id))?.name || 'Branch';
                  return {
                    value: String(s.id),
                    label: `[${bName}] ${s.partner_name} - ${s.site_name}`,
                    sublabel: s.address,
                    searchKeywords: `${bName} ${s.partner_name || ''} ${s.site_name || ''} ${s.address || ''}`,
                  };
                })}
              />
            </div>

            {/* Project Name */}
            <div>
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                Nama Project / Pekerjaan *
              </label>
              <input
                type="text"
                required
                placeholder="misal: Instalasi OLT & Fiber Gedung Utama"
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
                placeholder="misal: PRJ-2026-001"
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
                <option value="Selesai">✅ Selesai (Sudah Dikerjakan)</option>
                <option value="Dikerjakan">🔧 Dikerjakan (Sedang Berjalan)</option>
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
                placeholder="misal: Tim NOC / Nama Teknisi"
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

            {/* Description */}
            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-[#27332F] dark:text-[#B8CCC3] block mb-1.5">
                Deskripsi / Catatan Pekerjaan
              </label>
              <textarea
                rows="3"
                placeholder="Ringkasan lingkup pekerjaan, perangkat yang dipasang, atau catatan BAST..."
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
              <span>{loading ? 'Menyimpan...' : project ? 'Simpan Perubahan' : 'Simpan Project Baru'}</span>
            </button>
          </div>
        </form>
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
  onRefresh,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSiteFilter, setSelectedSiteFilter] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('');
  const [groupBy, setGroupBy] = useState('project_group'); // 'project_group' | 'site' | 'branch' | 'status' | 'none'
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [updatingId, setUpdatingId] = useState(null);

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
      const siteBranchId = p.site?.branch_id || sites.find((s) => s.id === p.site_id)?.branch_id;
      if (selectedBranch && String(siteBranchId) !== String(selectedBranch)) return false;
      if (selectedSiteFilter && String(p.site_id) !== String(selectedSiteFilter)) return false;
      if (selectedStatusFilter && p.status !== selectedStatusFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = p.name?.toLowerCase().includes(q);
        const matchCode = p.project_code?.toLowerCase().includes(q);
        const matchGroup = p.project_group?.toLowerCase().includes(q);
        const matchPIC = p.pic_name?.toLowerCase().includes(q);
        const matchDesc = p.description?.toLowerCase().includes(q);
        const matchSite = p.site?.site_name?.toLowerCase().includes(q);
        const matchPartner = p.site?.partner_name?.toLowerCase().includes(q);
        const matchBranch = p.site?.branch?.name?.toLowerCase().includes(q);
        if (!matchName && !matchCode && !matchGroup && !matchPIC && !matchDesc && !matchSite && !matchPartner && !matchBranch) {
          return false;
        }
      }
      return true;
    });
  }, [projects, sites, selectedBranch, selectedSiteFilter, selectedStatusFilter, searchQuery]);

  // Summary counts for filtered scope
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
      let key = '';
      let title = '';
      let subtitle = '';

      if (groupBy === 'project_group') {
        title = (p.project_group || 'Umum').trim();
        key = title.toLowerCase();
        subtitle = 'Kelompok Pekerjaan';
      } else if (groupBy === 'site') {
        const siteObj = p.site || sites.find((s) => s.id === p.site_id);
        const bName = siteObj?.branch?.name || branches.find((b) => b.id === siteObj?.branch_id)?.name || '';
        title = siteObj ? `${siteObj.partner_name} — ${siteObj.site_name}` : `Site #${p.site_id}`;
        key = `site-${p.site_id}`;
        subtitle = bName;
      } else if (groupBy === 'branch') {
        const siteObj = p.site || sites.find((s) => s.id === p.site_id);
        const branchObj = siteObj?.branch || branches.find((b) => b.id === siteObj?.branch_id);
        title = branchObj ? `${branchObj.name} (${branchObj.code})` : 'Tanpa Cabang';
        key = `branch-${branchObj?.id || 0}`;
        subtitle = branchObj?.province || '';
      } else if (groupBy === 'status') {
        title = p.status || 'Selesai';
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
    if (!window.confirm(`Hapus project "${project.name}"? Aset yang terdaftar di site tetap aman.`)) return;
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
              <span>Daftar & Pengelompokan Project</span>
            </h2>
            <p className="text-xs text-[#718078] dark:text-[#829A8F] mt-0.5">
              Pantau progres pengerjaan project per site, kelompokkan berdasarkan kategori pekerjaan, dan perbarui status real-time.
            </p>
          </div>

          {!isAuditor && (
            <button
              type="button"
              onClick={() => onOpenProjectModal(null, selectedSiteFilter || '')}
              className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs flex items-center space-x-1.5 transition-all shadow-md shadow-[#0F766E]/20 active:scale-95 shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Project Baru</span>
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
            {/* Search */}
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

            {/* Branch Filter */}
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

            {/* Site Filter */}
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

            {/* Status Filter */}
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

          {/* Grouping Mode Switcher */}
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

      {/* Grouped Project List */}
      {groupedSections.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-sm">
          <FolderKanban className="w-10 h-10 text-[#718078] dark:text-[#829A8F] mx-auto mb-3 opacity-60" />
          <h3 className="text-sm font-bold text-[#27332F] dark:text-[#F1F5F2]">
            Belum Ada Daftar Project
          </h3>
          <p className="text-xs text-[#718078] dark:text-[#829A8F] mt-1">
            {searchQuery || selectedStatusFilter || selectedSiteFilter
              ? 'Tidak ada project yang cocok dengan filter saat ini.'
              : 'Klik "Tambah Project Baru" untuk mulai mencatat dan mengelompokkan project di setiap site.'}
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
                      const siteObj = proj.site || sites.find((s) => s.id === proj.site_id);
                      const branchObj = siteObj?.branch || branches.find((b) => b.id === siteObj?.branch_id);

                      return (
                        <div
                          key={proj.id}
                          className="p-3.5 rounded-xl bg-[#F8F7F2]/70 dark:bg-[#223B35]/60 border border-[#E4E5DC] dark:border-[#355047] hover:border-[#0F766E]/50 dark:hover:border-[#8DD6BB]/40 transition-all flex flex-col justify-between space-y-3"
                        >
                          <div className="space-y-2">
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
                                <h4 className="text-xs sm:text-sm font-bold text-[#27332F] dark:text-[#F1F5F2] mt-1.5 leading-snug">
                                  {proj.name}
                                </h4>
                              </div>
                              <ProjectStatusBadge status={proj.status} />
                            </div>

                            {/* Site & Branch Reference */}
                            {siteObj && (
                              <div className="flex items-start space-x-1.5 text-[11px] text-[#718078] dark:text-[#B8CCC3]">
                                <MapPin className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#8DD6BB] shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                  <span className="font-semibold text-[#27332F] dark:text-[#F1F5F2]">
                                    {siteObj.partner_name}
                                  </span>{' '}
                                  — {siteObj.site_name}
                                  {branchObj && (
                                    <span className="ml-1.5 inline-flex items-center text-[10px] text-[#0F766E] dark:text-[#8DD6BB] font-bold">
                                      ({branchObj.code})
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* PIC & Dates */}
                            {(proj.pic_name || proj.start_date || proj.end_date) && (
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#718078] dark:text-[#829A8F]">
                                {proj.pic_name && (
                                  <span className="inline-flex items-center space-x-1">
                                    <User className="w-3 h-3" />
                                    <span>PIC: <strong className="text-[#27332F] dark:text-[#B8CCC3]">{proj.pic_name}</strong></span>
                                  </span>
                                )}
                                {(proj.start_date || proj.end_date) && (
                                  <span className="inline-flex items-center space-x-1">
                                    <Calendar className="w-3 h-3" />
                                    <span>
                                      {proj.start_date || '...'} &rarr; {proj.end_date || 'Selesai'}
                                    </span>
                                  </span>
                                )}
                              </div>
                            )}

                            {proj.description && (
                              <p className="text-[11px] text-[#718078] dark:text-[#B8CCC3] bg-white dark:bg-[#172A27]/80 p-2 rounded-lg border border-[#E4E5DC] dark:border-[#355047] line-clamp-2">
                                {proj.description}
                              </p>
                            )}
                          </div>

                          {/* Card Footer: Quick Status Change + Actions */}
                          {!isAuditor && (
                            <div className="pt-2.5 border-t border-[#E4E5DC] dark:border-[#355047] flex items-center justify-between gap-2">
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
                                  title="Edit Project"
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
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ProjectManager;
