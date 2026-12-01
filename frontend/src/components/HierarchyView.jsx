import React, { useState } from 'react';
import { Building2, Building, MapPin, ChevronDown, ChevronRight, Server, Copy, Check, Edit2, Trash2, Tag, Box, QrCode, Lock, ArrowRightLeft, Layers, Gift, FileText, FolderKanban, Plus, Calendar, User, Printer } from 'lucide-react';
import { updateProject } from '../api';
import { ProjectStatusBadge, PROJECT_STATUSES } from './ProjectManager';
import ProjectCompletionModal from './ProjectCompletionModal';

export const StatusBadge = ({ status }) => {
  if (status === 'Aktif') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 mr-1.5 animate-pulse"></span>
        Aktif
      </span>
    );
  }
  if (status === 'Nonaktif') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-500/10 dark:text-[#829A8F] dark:border-slate-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mr-1.5"></span>
        Nonaktif
      </span>
    );
  }
  if (status === 'Maintenance') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 mr-1.5"></span>
        Maintenance
      </span>
    );
  }
  if (status === 'Rusak') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400 mr-1.5"></span>
        Rusak
      </span>
    );
  }
  if (status === 'Retired') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-purple-400 mr-1.5"></span>
        Retired
      </span>
    );
  }
  if (status === 'Hilang') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500 dark:bg-red-400 mr-1.5"></span>
        Hilang
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-[#1D332E] dark:text-[#B8CCC3] dark:border-[#355047]">
      {status || 'Aktif'}
    </span>
  );
};

export const ConditionBadge = ({ condition }) => {
  if (condition === 'Baik') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 shadow-sm">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 mr-1.5"></span>
        Baik
      </span>
    );
  }
  if (condition === 'Perlu Perbaikan') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20 shadow-sm">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 mr-1.5"></span>
        Perlu Perbaikan
      </span>
    );
  }
  if (condition === 'Rusak') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20 shadow-sm">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400 mr-1.5"></span>
        Rusak
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-[#1D332E] dark:text-[#B8CCC3] dark:border-[#355047] shadow-sm">
      {condition || 'Baik'}
    </span>
  );
};

export const OwnershipBadge = ({ ownership }) => {
  if (ownership === 'Aset Hibah') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 shrink-0 shadow-sm" title="Aset Hibah ke Mitra/Instansi">
        <Gift className="w-3 h-3 mr-1 text-amber-600 dark:text-amber-400" />
        Hibah
      </span>
    );
  }
  if (ownership === 'Aset Kontrak') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 shrink-0 shadow-sm" title="Aset Kontrak / Sewa / Kerja Sama">
        <FileText className="w-3 h-3 mr-1 text-indigo-600 dark:text-indigo-400" />
        Kontrak
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-[#31584C]/40 dark:text-[#8DD6BB] dark:border-[#355047] shrink-0 shadow-sm" title="Aset Tetap Milik Perusahaan">
      <Building2 className="w-3 h-3 mr-1 text-blue-600 dark:text-[#8DD6BB]" />
      Aset Tetap
    </span>
  );
};

export const parseSNList = (rawSN) => {
  if (!rawSN) return [];
  const replaced = rawSN.replace(/\r\n/g, ',').replace(/\n/g, ',').replace(/;/g, ',');
  return replaced.split(',').map((s) => s.trim()).filter(Boolean);
};

const HierarchyView = ({
  user,
  hierarchy,
  branches,
  segments,
  selectedBranch,
  setSelectedBranch,
  selectedSegment,
  setSelectedSegment,
  selectedOwnership,
  setSelectedOwnership,
  onEditAsset,
  onDeleteAsset,
  onOpenQRCodeModal,
  onOpenTransferModal,
  onOpenProjectModal,
  onRefresh,
  searchQuery,
}) => {
  const [openSites, setOpenSites] = useState({});
  const [copiedSN, setCopiedSN] = useState(null);
  const [expandedSNs, setExpandedSNs] = useState({});
  const [selectedBuildingPerSite, setSelectedBuildingPerSite] = useState({});
  const [selectedProjectPerSite, setSelectedProjectPerSite] = useState({});
  const [updatingProjectId, setUpdatingProjectId] = useState(null);
  const [printingProject, setPrintingProject] = useState(null);

  const handleQuickProjectStatusChange = async (e, project, newStatus) => {
    e.stopPropagation();
    if (isAuditor || project.status === newStatus) return;
    setUpdatingProjectId(project.id);
    try {
      await updateProject(project.id, { ...project, status: newStatus });
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(err.response?.data?.error || 'Gagal memperbarui status project.');
    } finally {
      setUpdatingProjectId(null);
    }
  };

  const isAuditor = user?.role === 'Auditor';
  const isBranchAdmin = user?.role === 'Branch Admin';
  const isBranchScoped = isBranchAdmin || (user?.role !== 'Super Admin' && user?.role !== 'Super User' && user?.username !== 'admin' && Boolean(user?.branch_id));

  const toggleSite = (siteId) => {
    setOpenSites((prev) => ({
      ...prev,
      [siteId]: !prev[siteId],
    }));
  };

  const toggleExpandSN = (assetId) => {
    setExpandedSNs((prev) => ({
      ...prev,
      [assetId]: !prev[assetId],
    }));
  };

  const handleCopySN = (e, sn) => {
    e.stopPropagation();
    navigator.clipboard.writeText(sn);
    setCopiedSN(sn);
    setTimeout(() => setCopiedSN(null), 2000);
  };

  const availableBranches = (branches && branches.length > 0)
    ? branches
    : (hierarchy ? hierarchy.map((h) => h.branch).filter(Boolean) : []);

  // Filter hierarchy tree reactively based on selectedSegment and searchQuery
  const filteredHierarchy = (hierarchy || []).map((branchGroup) => {
    const { branch, site_groups } = branchGroup;

    const filteredSiteGroups = (site_groups || []).map((siteGroup) => {
      const { site, category_groups } = siteGroup;

      const filteredCategoryGroups = (category_groups || []).map((catGroup) => {
        const { category, assets } = catGroup;

        const matchingAssets = (assets || []).filter((asset) => {
          // Filter by Segment
          if (selectedSegment && String(asset.segment_id) !== String(selectedSegment)) {
            return false;
          }

          // Filter by Ownership (Aset Tetap vs Aset Hibah)
          if (selectedOwnership && (asset.ownership || 'Aset Tetap') !== selectedOwnership) {
            return false;
          }

          // Global Multi-field Search Filter
          if (!searchQuery || !searchQuery.trim()) return true;
          const q = searchQuery.toLowerCase().trim();

          const matchSN = asset.serial_number && asset.serial_number.toLowerCase().includes(q);
          const matchBrand = asset.brand && asset.brand.toLowerCase().includes(q);
          const matchModel = asset.model && asset.model.toLowerCase().includes(q);
          const matchBuilding = asset.building && asset.building.toLowerCase().includes(q);
          const matchLocation = asset.location_detail && asset.location_detail.toLowerCase().includes(q);
          const matchNotes = asset.notes && asset.notes.toLowerCase().includes(q);
          const matchStatus = asset.status && asset.status.toLowerCase().includes(q);
          const matchOwnership = (asset.ownership || 'Aset Tetap').toLowerCase().includes(q);
          const matchSegment = asset.segment?.name && asset.segment.name.toLowerCase().includes(q);
          const matchSiteName = site?.site_name && site.site_name.toLowerCase().includes(q);
          const matchPartner = site?.partner_name && site.partner_name.toLowerCase().includes(q);
          const matchAddress = site?.address && site.address.toLowerCase().includes(q);
          const matchCategory = category?.name && category.name.toLowerCase().includes(q);
          const matchBranchName = branch?.name && branch.name.toLowerCase().includes(q);
          const matchBranchCode = branch?.code && branch.code.toLowerCase().includes(q);

          return (
            matchSN ||
            matchBrand ||
            matchModel ||
            matchBuilding ||
            matchLocation ||
            matchNotes ||
            matchStatus ||
            matchOwnership ||
            matchSegment ||
            matchSiteName ||
            matchPartner ||
            matchAddress ||
            matchCategory ||
            matchBranchName ||
            matchBranchCode
          );
        });

        return {
          ...catGroup,
          assets: matchingAssets,
        };
      }).filter((catGroup) => catGroup.assets.length > 0);

      const totalMatchingUnits = filteredCategoryGroups.reduce((acc, cat) => {
        return acc + cat.assets.reduce((sum, a) => sum + a.unit_count, 0);
      }, 0);

      return {
        ...siteGroup,
        category_groups: filteredCategoryGroups,
        totalMatchingUnits,
      };
    }).filter((siteGroup) => {
      // If there is an active search, segment filter, or ownership filter, keep sites with matching devices OR matching projects
      if (searchQuery && !selectedSegment && !selectedOwnership) {
        const q = searchQuery.toLowerCase().trim();
        const matchProject = (siteGroup.site?.projects || []).some(
          (p) =>
            p.name?.toLowerCase().includes(q) ||
            p.project_group?.toLowerCase().includes(q) ||
            p.project_code?.toLowerCase().includes(q)
        );
        return siteGroup.category_groups.length > 0 || matchProject;
      }
      if (selectedSegment || selectedOwnership) {
        return siteGroup.category_groups.length > 0;
      }
      return true;
    });

    return {
      ...branchGroup,
      site_groups: filteredSiteGroups,
    };
  }).filter((branchGroup) => {
    // If there is an active search or segment filter, only keep branches with matching sites
    if (searchQuery || selectedSegment) {
      return branchGroup.site_groups.length > 0;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* LEVEL 1: Branch & Segment Navigation & Filter */}
      <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-[#1D332E] border border-slate-200/80 dark:border-[#355047] shadow-sm dark:shadow-xl space-y-3 sm:space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="flex items-center space-x-1.5 text-[#0F766E] dark:text-[#8DD6BB] text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Level 1: Branch / Cabang Daerah</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F1F5F2] mt-0.5 sm:mt-1">Pilih Cabang Utama</h2>
          </div>

          {/* Branch Selector Pills */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {!isBranchScoped && (
              <button
                type="button"
                onClick={() => setSelectedBranch('')}
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all active:scale-95 ${
                  selectedBranch === ''
                    ? 'bg-[#0F766E] text-white shadow-md shadow-[#0F766E]/25'
                    : 'bg-[#F8F7F2] text-[#27332F] hover:text-[#0F766E] border border-[#E4E5DC] dark:bg-[#142522] dark:text-[#B8CCC3] dark:hover:text-[#F1F5F2] dark:border-[#355047]'
                }`}
              >
                Semua Cabang
              </button>
            )}

            {availableBranches.map((b) => (
              <button
                key={b.id}
                type="button"
                disabled={isBranchScoped && String(b.id) !== selectedBranch}
                onClick={() => setSelectedBranch(String(b.id))}
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all active:scale-95 disabled:opacity-50 ${
                  selectedBranch === String(b.id)
                    ? 'bg-[#0F766E] text-white shadow-md shadow-[#0F766E]/25'
                    : 'bg-[#F8F7F2] text-[#27332F] hover:text-[#0F766E] border border-[#E4E5DC] dark:bg-[#142522] dark:text-[#B8CCC3] dark:hover:text-[#F1F5F2] dark:border-[#355047]'
                }`}
              >
                {b.name} ({b.code})
              </button>
            ))}
          </div>
        </div>

        {/* Segment Filter Header Tabs */}
        {segments && segments.length > 0 && (
          <div className="pt-2.5 sm:pt-3 border-t border-slate-200/80 dark:border-[#355047] flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-[11px] sm:text-xs font-bold text-[#718078] dark:text-[#829A8F] dark:text-[#829A8F] mr-1 flex items-center space-x-1">
              <Layers className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
              <span>Filter Segmen:</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedSegment('')}
              className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-all ${
                selectedSegment === ''
                  ? 'bg-violet-600 text-white shadow-md shadow-violet-500/20'
                  : 'bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 dark:bg-[#142522] dark:text-[#829A8F] dark:hover:text-white dark:border-[#355047]'
              }`}
            >
              Semua Segmen
            </button>
            {segments.map((seg) => (
              <button
                key={seg.id}
                type="button"
                onClick={() => setSelectedSegment(String(seg.id))}
                className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                  selectedSegment === String(seg.id)
                    ? 'text-[#27332F] dark:text-[#F1F5F2] shadow-md'
                    : 'bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 dark:bg-[#142522] dark:text-[#829A8F] dark:hover:text-white dark:border-[#355047]'
                }`}
                style={
                  selectedSegment === String(seg.id)
                    ? { backgroundColor: seg.color || '#8b5cf6', borderColor: seg.color || '#8b5cf6' }
                    : {}
                }
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: seg.color || '#8b5cf6' }} />
                <span>{seg.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* Ownership Filter Header Tabs */}
        <div className="pt-2.5 sm:pt-3 border-t border-slate-200/80 dark:border-[#355047] flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="text-[11px] sm:text-xs font-bold text-[#718078] dark:text-[#829A8F] dark:text-[#829A8F] mr-1 flex items-center space-x-1">
            <Building2 className="w-3.5 h-3.5 text-blue-500 dark:text-[#8DD6BB]" />
            <span>Status Kepemilikan:</span>
          </span>
          <button
            type="button"
            onClick={() => setSelectedOwnership && setSelectedOwnership('')}
            className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-all ${
              !selectedOwnership
                ? 'bg-[#183B3A] dark:bg-[#31584C] text-white shadow-md shadow-[#183B3A]/20'
                : 'bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 dark:bg-[#142522] dark:text-[#829A8F] dark:hover:text-white dark:border-[#355047]'
            }`}
          >
            Semua Kepemilikan
          </button>
          <button
            type="button"
            onClick={() => setSelectedOwnership && setSelectedOwnership('Aset Tetap')}
            className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center space-x-1 ${
              selectedOwnership === 'Aset Tetap'
                ? 'bg-[#183B3A] dark:bg-[#31584C] text-white shadow-md shadow-[#183B3A]/20'
                : 'bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 dark:bg-[#142522] dark:text-[#829A8F] dark:hover:text-white dark:border-[#355047]'
            }`}
          >
            <Building2 className="w-3 h-3 mr-1 text-blue-500 dark:text-[#8DD6BB]" />
            <span>Aset Tetap</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedOwnership && setSelectedOwnership('Aset Hibah')}
            className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center space-x-1 ${
              selectedOwnership === 'Aset Hibah'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                : 'bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 dark:bg-[#142522] dark:text-[#829A8F] dark:hover:text-white dark:border-[#355047]'
            }`}
          >
            <Gift className="w-3 h-3 mr-1 text-amber-500 dark:text-amber-400" />
            <span>Aset Hibah</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedOwnership && setSelectedOwnership('Aset Kontrak')}
            className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center space-x-1 ${
              selectedOwnership === 'Aset Kontrak'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-500/25'
                : 'bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 dark:bg-[#142522] dark:text-[#829A8F] dark:hover:text-white dark:border-[#355047]'
            }`}
          >
            <FileText className={`w-3 h-3 mr-1 ${selectedOwnership === 'Aset Kontrak' ? 'text-white' : 'text-indigo-500 dark:text-indigo-400'}`} />
            <span>Aset Kontrak</span>
          </button>
        </div>
      </div>

      {/* Auditor Banner Notification */}
      {isAuditor && (
        <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs flex items-center space-x-2">
          <Lock className="w-4 h-4 shrink-0 text-purple-400" />
          <span>Anda masuk sebagai <strong>Auditor (Read-Only Mode)</strong>. Tombol tambah, edit, dan hapus disembunyikan.</span>
        </div>
      )}

      {/* HIRARKI CONTENT (Level 1 -> Level 2 -> Level 3 -> Level 4) */}
      {filteredHierarchy.length === 0 ? (
        <div className="p-8 sm:p-12 text-center rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047]">
          <Server className="w-10 h-10 sm:w-12 sm:h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-[#27332F] dark:text-[#B8CCC3] text-sm sm:text-base font-semibold">
            {searchQuery ? `Tidak Ada Aset Ditemukan untuk "${searchQuery}"` : 'Tidak Ada Data Aset Ditemukan'}
          </h3>
          <p className="text-[#718078] dark:text-[#829A8F] text-xs mt-1">Coba sesuaikan filter branch atau kata kunci pencarian Anda.</p>
        </div>
      ) : (
        filteredHierarchy.map((branchGroup) => {
          const { branch, site_groups } = branchGroup;

          return (
            <div key={branch.id} className="rounded-2xl bg-white dark:bg-[#1D332E] border border-slate-200/80 dark:border-[#355047] overflow-hidden shadow-sm dark:shadow-xl">
              
              {/* BRANCH HEADER (Level 1 Header) */}
              <div className="p-3.5 sm:p-5 bg-[#F8F7F2] dark:bg-[#142522] border-b border-slate-200/80 dark:border-[#355047] flex items-center justify-between gap-2">
                <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
                  <div className="p-2 sm:p-2.5 rounded-xl bg-[#DDF3EC] dark:bg-[#31584C]/40 text-[#0F766E] dark:text-[#8DD6BB] border border-[#BBE5D7] dark:border-[#0F766E]/20 shrink-0">
                    <Building2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F1F5F2] truncate">{branch.name}</h3>
                      <span className="px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold bg-slate-100 dark:bg-[#1D332E] text-slate-700 dark:text-[#B8CCC3] border border-slate-200 dark:border-[#355047] shrink-0">
                        {branch.code}
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-[#718078] dark:text-[#829A8F] dark:text-[#829A8F] mt-0.5 truncate">Provinsi: {branch.province} • {site_groups.length} Site Aktif</p>
                  </div>
                </div>

                {/* Branch-level Expand All / Collapse All Buttons */}
                {site_groups.length > 0 && (
                  <div className="flex items-center space-x-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const newOpen = { ...openSites };
                        site_groups.forEach((sg) => {
                          newOpen[sg.site.id] = true;
                        });
                        setOpenSites(newOpen);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 dark:bg-[#1D332E] dark:hover:bg-[#2B4840] dark:text-[#B8CCC3] dark:border-[#355047] hover:text-slate-900 dark:hover:text-white transition-all active:scale-95 shadow-sm"
                      title="Buka semua dropdown site di cabang ini"
                    >
                      Buka Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const newOpen = { ...openSites };
                        site_groups.forEach((sg) => {
                          newOpen[sg.site.id] = false;
                        });
                        setOpenSites(newOpen);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 dark:bg-[#1D332E] dark:hover:bg-[#2B4840] dark:text-[#B8CCC3] dark:border-[#355047] hover:text-slate-900 dark:hover:text-white transition-all active:scale-95 shadow-sm"
                      title="Tutup semua dropdown site di cabang ini"
                    >
                      Tutup Semua
                    </button>
                  </div>
                )}
              </div>

              {/* LEVEL 2: Mitra & Site Spesifik Accordions */}
              <div className="p-3 sm:p-6 space-y-3 sm:space-y-4">
                {site_groups.length === 0 ? (
                  <p className="text-xs text-[#718078] dark:text-[#829A8F] italic p-3">Belum ada site/mitra terdaftar di cabang ini.</p>
                ) : (
                  site_groups.map((siteGroup) => {
                    const { site, category_groups, totalMatchingUnits } = siteGroup;
                    const isOpen = Boolean(openSites[site.id]) || Boolean(searchQuery);

                    return (
                      <div key={site.id} className="rounded-xl bg-slate-50/70 dark:bg-[#142522]/60 border border-slate-200/80 dark:border-[#355047] overflow-hidden shadow-sm">
                        
                        {/* SITE ACCORDION HEADER (Level 2) */}
                        <div
                          onClick={() => toggleSite(site.id)}
                          className="w-full p-3 sm:p-4 flex items-center justify-between gap-2 bg-slate-100/50 hover:bg-slate-200/50 dark:bg-transparent dark:hover:bg-white dark:bg-[#1D332E] cursor-pointer transition-colors text-left select-none"
                        >
                          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
                            <div className="shrink-0 text-[#0F766E] dark:text-[#8DD6BB]">
                              {isOpen ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-[#718078] dark:text-[#829A8F] dark:text-[#829A8F]" />
                              )}
                            </div>
                            <div className="p-1.5 sm:p-2 rounded-lg bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-200/60 dark:border-transparent shrink-0">
                              <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                <span className="text-xs font-bold text-[#0F766E] dark:text-[#8DD6BB] break-words">{site.partner_name}</span>
                                <span className="text-[#718078] dark:text-[#829A8F] dark:text-slate-600 hidden sm:inline">•</span>
                                <h4 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-[#F1F5F2] break-words">{site.site_name}</h4>
                              </div>
                              {site.address && (
                                <p className="text-[10px] sm:text-xs text-[#718078] dark:text-[#829A8F] dark:text-[#829A8F] mt-0.5 break-words line-clamp-1">{site.address}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                            {(site.projects || []).length > 0 && (() => {
                              const siteProjects = site.projects || [];
                              const doneProjectsCount = siteProjects.filter((p) => p.status === 'Selesai').length;
                              return (
                                <span
                                  className="px-2 sm:px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-semibold bg-[#DDF3EC] text-[#16845B] border border-[#BBE5D7] dark:bg-[#31584C]/60 dark:text-[#8DD6BB] dark:border-[#355047] whitespace-nowrap shadow-sm flex items-center space-x-1"
                                  title={`${siteProjects.length} Project (${doneProjectsCount} Selesai)`}
                                >
                                  <FolderKanban className="w-3 h-3" />
                                  <span>{siteProjects.length} Project ({doneProjectsCount} Selesai)</span>
                                </span>
                              );
                            })()}
                            <span className="px-2 sm:px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-medium bg-white dark:bg-[#1D332E] text-slate-700 dark:text-[#B8CCC3] border border-slate-200 dark:border-[#355047] whitespace-nowrap shadow-sm">
                              {totalMatchingUnits} Unit
                            </span>
                          </div>
                        </div>

                        {/* ACCORDION CONTENT (Level 3 Category & Level 4 Assets + Site Projects) */}
                        {isOpen && (() => {
                          const siteProjects = site.projects || [];
                          const activeProjectFilter = selectedProjectPerSite[site.id] || '';

                          // Group siteProjects by project_group neatly
                          const groupedSiteProjects = Array.from(
                            siteProjects.reduce((acc, p) => {
                              const grpName = (p.project_group || 'Umum').trim();
                              if (!acc.has(grpName)) acc.set(grpName, []);
                              acc.get(grpName).push(p);
                              return acc;
                            }, new Map()).entries()
                          );

                          const siteBuildings = Array.from(
                            new Set(
                              category_groups
                                .flatMap((cg) => cg.assets)
                                .map((a) => (a.building ? a.building.trim() : ''))
                                .filter(Boolean)
                            )
                          ).sort((a, b) => a.localeCompare(b));

                          const activeBuilding = selectedBuildingPerSite[site.id] || '';

                          const displayedCategoryGroups = category_groups.map((catGroup) => {
                            let list = catGroup.assets;
                            if (activeBuilding) {
                              list = list.filter((a) => (a.building || '').trim() === activeBuilding);
                            }
                            if (activeProjectFilter) {
                              list = list.filter((a) => String(a.project_id || '') === String(activeProjectFilter));
                            }
                            return {
                              ...catGroup,
                              assets: list,
                            };
                          }).filter((catGroup) => catGroup.assets.length > 0);

                          return (
                            <div className="p-3 sm:p-4 border-t border-slate-200/60 dark:border-[#355047] bg-white/70 dark:bg-[#1D332E] space-y-4 sm:space-y-5">
                              
                              {/* Site Projects List Panel (Grouped by Kelompok Project) */}
                              <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-[#142522]/85 border border-[#E4E5DC] dark:border-[#355047] space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center space-x-2">
                                    <FolderKanban className="w-4 h-4 text-[#0F766E] dark:text-[#8DD6BB]" />
                                    <span className="text-xs font-bold text-[#27332F] dark:text-[#F1F5F2]">
                                      Daftar Project di Site Ini
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white dark:bg-[#223B35] text-[#0F766E] dark:text-[#8DD6BB] border border-[#E4E5DC] dark:border-[#355047]">
                                      {siteProjects.length} Project • {siteProjects.filter((p) => p.status === 'Selesai').length} Selesai
                                    </span>
                                  </div>

                                  <div className="flex items-center space-x-2">
                                    {activeProjectFilter && (
                                      <button
                                        type="button"
                                        onClick={() => setSelectedProjectPerSite((prev) => ({ ...prev, [site.id]: '' }))}
                                        className="text-[11px] font-semibold text-[#0F766E] dark:text-[#8DD6BB] hover:underline"
                                      >
                                        Tampilkan Semua Aset
                                      </button>
                                    )}
                                    {!isAuditor && onOpenProjectModal && (
                                      <button
                                        type="button"
                                        onClick={() => onOpenProjectModal(null, String(site.id))}
                                        className="px-2.5 py-1 rounded-lg bg-[#0F766E] hover:bg-[#16845B] text-white text-[11px] font-bold flex items-center space-x-1 transition-all active:scale-95 shadow-sm"
                                      >
                                        <Plus className="w-3 h-3" />
                                        <span>Tambah Project</span>
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {siteProjects.length === 0 ? (
                                  <p className="text-[11px] text-[#718078] dark:text-[#829A8F] italic">
                                    Belum ada daftar project yang dicatat pada site ini.
                                  </p>
                                ) : (
                                  <div className="space-y-2.5">
                                    {groupedSiteProjects.map(([groupName, items]) => (
                                      <div key={groupName} className="space-y-1.5">
                                        <div className="flex items-center space-x-1.5 text-[10px] font-bold text-[#718078] dark:text-[#829A8F] uppercase tracking-wider">
                                          <Layers className="w-3 h-3 text-[#D9A441]" />
                                          <span>Kelompok: {groupName} ({items.length})</span>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                          {items.map((proj) => {
                                            const linkedAssetsCount = category_groups.reduce(
                                              (sum, cg) => sum + cg.assets.filter((a) => String(a.project_id || '') === String(proj.id)).length,
                                              0
                                            );
                                            const isProjectSelected = String(activeProjectFilter) === String(proj.id);

                                            return (
                                              <div
                                                key={proj.id}
                                                className={`p-2.5 rounded-xl bg-white dark:bg-[#1D332E] border transition-all flex flex-col justify-between gap-2 ${
                                                  isProjectSelected
                                                    ? 'border-[#0F766E] ring-1 ring-[#0F766E]/30 shadow-sm'
                                                    : 'border-[#E4E5DC] dark:border-[#355047]'
                                                }`}
                                              >
                                                <div className="flex items-start justify-between gap-2">
                                                  <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-1">
                                                      {proj.project_code && (
                                                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F8F7F2] dark:bg-[#223B35] text-[#0F766E] dark:text-[#8DD6BB] border border-[#E4E5DC] dark:border-[#355047]">
                                                          {proj.project_code}
                                                        </span>
                                                      )}
                                                      <span className="text-xs font-bold text-[#27332F] dark:text-[#F1F5F2] break-words">
                                                        {proj.name}
                                                      </span>
                                                    </div>
                                                    {(proj.pic_name || proj.start_date || proj.end_date) && (
                                                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-[#718078] dark:text-[#829A8F] mt-1">
                                                        {proj.pic_name && (
                                                          <span className="inline-flex items-center space-x-1">
                                                            <User className="w-2.5 h-2.5" />
                                                            <span>{proj.pic_name}</span>
                                                          </span>
                                                        )}
                                                        {(proj.start_date || proj.end_date) && (
                                                          <span className="inline-flex items-center space-x-1">
                                                            <Calendar className="w-2.5 h-2.5" />
                                                            <span>{proj.start_date || '...'} &rarr; {proj.end_date || 'Selesai'}</span>
                                                          </span>
                                                        )}
                                                      </div>
                                                    )}
                                                  </div>

                                                  <div className="shrink-0">
                                                    <ProjectStatusBadge status={proj.status} />
                                                  </div>
                                                </div>

                                                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-[#F4F2EB] dark:border-[#355047]/60">
                                                  <div className="flex items-center space-x-1.5">
                                                    {!isAuditor && (
                                                      <select
                                                        disabled={updatingProjectId === proj.id}
                                                        value={proj.status}
                                                        onChange={(e) => handleQuickProjectStatusChange(e, proj, e.target.value)}
                                                        className="bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2 py-0.5 text-[10px] font-semibold text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none cursor-pointer"
                                                        title="Ubah status project"
                                                      >
                                                        {PROJECT_STATUSES.map((st) => (
                                                          <option key={st} value={st}>
                                                            {st}
                                                          </option>
                                                        ))}
                                                      </select>
                                                    )}
                                                    {linkedAssetsCount > 0 && (
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          setSelectedProjectPerSite((prev) => ({
                                                            ...prev,
                                                            [site.id]: isProjectSelected ? '' : String(proj.id),
                                                          }))
                                                        }
                                                        className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                                                          isProjectSelected
                                                            ? 'bg-[#0F766E] text-white border-[#0F766E]'
                                                            : 'bg-[#DDF3EC] text-[#0F766E] border-[#BBE5D7] dark:bg-[#31584C]/50 dark:text-[#8DD6BB] dark:border-[#355047]'
                                                        }`}
                                                      >
                                                        {isProjectSelected ? 'Filter Aktif' : `${linkedAssetsCount} Perangkat`}
                                                      </button>
                                                    )}
                                                  </div>

                                                  <div className="flex items-center space-x-1">
                                                    <button
                                                      type="button"
                                                      onClick={() => setPrintingProject(proj)}
                                                      className="p-1 rounded-lg text-[#B08029] hover:bg-[#FDF6E9] dark:text-[#D9A441] dark:hover:bg-[#2B4840]"
                                                      title="Cetak Formulir Penyelesaian Project"
                                                    >
                                                      <Printer className="w-3 h-3" />
                                                    </button>
                                                    {!isAuditor && onOpenProjectModal && (
                                                      <button
                                                        type="button"
                                                        onClick={() => onOpenProjectModal(proj, String(site.id))}
                                                        className="p-1 rounded-lg text-[#718078] hover:text-[#0F766E] dark:text-[#829A8F] dark:hover:text-[#8DD6BB] hover:bg-[#F4F2EB] dark:hover:bg-[#2B4840]"
                                                        title="Edit detail project"
                                                      >
                                                        <Edit2 className="w-3 h-3" />
                                                      </button>
                                                    )}
                                                  </div>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                              {/* Sub-Site / Gedung / Plot Filter Pills */}
                              {siteBuildings.length > 0 && (
                                <div className="p-2.5 sm:p-3 rounded-xl bg-slate-100/90 dark:bg-[#142522]/80 border border-slate-200 dark:border-[#355047] space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                                    <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-800 dark:text-[#F1F5F2]">
                                      <Building className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#8DD6BB]" />
                                      <span>Filter Plot / Gedung di Site Ini:</span>
                                    </div>
                                    {activeBuilding && (
                                      <button
                                        type="button"
                                        onClick={() => setSelectedBuildingPerSite((prev) => ({ ...prev, [site.id]: '' }))}
                                        className="text-[11px] font-semibold text-[#0F766E] dark:text-[#8DD6BB] hover:underline"
                                      >
                                        Tampilkan Semua Gedung
                                      </button>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedBuildingPerSite((prev) => ({ ...prev, [site.id]: '' }))}
                                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                                        !activeBuilding
                                          ? 'bg-[#0F766E] text-white shadow-sm font-semibold'
                                          : 'bg-white dark:bg-[#172A27] text-slate-700 dark:text-[#B8CCC3] border border-slate-200 dark:border-[#355047] hover:text-[#0F766E] dark:hover:text-[#8DD6BB]'
                                      }`}
                                    >
                                      🏢 Semua Gedung ({totalMatchingUnits} Unit)
                                    </button>

                                    {siteBuildings.map((bName) => {
                                      const bUnitCount = category_groups.reduce(
                                        (acc, cat) => acc + cat.assets.filter((a) => (a.building || '').trim() === bName).reduce((sum, a) => sum + a.unit_count, 0),
                                        0
                                      );
                                      const isSelected = activeBuilding === bName;

                                      return (
                                        <button
                                          key={bName}
                                          type="button"
                                          onClick={() => setSelectedBuildingPerSite((prev) => ({ ...prev, [site.id]: bName }))}
                                          className={`px-2.5 py-1 rounded-lg text-xs transition-all flex items-center space-x-1.5 ${
                                            isSelected
                                              ? 'bg-[#0F766E] text-white shadow-sm font-bold'
                                              : 'bg-white dark:bg-[#172A27] text-slate-700 dark:text-[#B8CCC3] border border-slate-200 dark:border-[#355047] hover:border-cyan-400 dark:hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-[#8DD6BB] font-medium'
                                          }`}
                                        >
                                          <span>🏢 {bName}</span>
                                          <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                                            isSelected ? 'bg-[#183B3A] text-white' : 'bg-slate-100 dark:bg-[#1D332E] text-slate-600 dark:text-[#829A8F]'
                                          }`}>
                                            {bUnitCount} unit
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {displayedCategoryGroups.length === 0 ? (
                                <p className="text-xs text-[#718078] dark:text-[#829A8F] italic p-2">
                                  {activeBuilding ? `Tidak ada perangkat di gedung "${activeBuilding}".` : 'Belum ada aset terdaftar pada site ini.'}
                                </p>
                              ) : (
                                displayedCategoryGroups.map((catGroup) => {
                                  const { category, assets: filteredAssets } = catGroup;

                                  if (filteredAssets.length === 0) return null;

                                  return (
                                    <div key={category.id} className="space-y-2.5 sm:space-y-3">
                                      
                                      {/* LEVEL 3: Category Badge Header */}
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <Tag className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                                        <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                                          Level 3: Kategori {category.name}
                                        </span>
                                        <span className="text-[10px] text-[#718078] dark:text-[#829A8F]">
                                          ({filteredAssets.length} tipe model)
                                        </span>
                                      </div>

                                      {/* LEVEL 4: Asset Cards Grid */}
                                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                        {filteredAssets.map((asset) => {
                                          const snList = parseSNList(asset.serial_number);
                                          const isExpanded = expandedSNs[asset.id];
                                          const displaySNs = isExpanded ? snList : snList.slice(0, 3);
                                          const segmentName = asset.segment?.name || 'Umum';
                                          const segmentColor = asset.segment?.color || '#718078';

                                          return (
                                            <div
                                              key={asset.id}
                                              className="p-3 sm:p-3.5 rounded-xl bg-white dark:bg-[#142522] border border-slate-200/80 dark:border-[#355047] hover:border-slate-300 dark:hover:border-[#E4E5DC] dark:border-[#355047] transition-all space-y-2.5 relative group shadow-sm"
                                            >
                                              {/* Card Top: Brand/Model on left & Status/Condition on right */}
                                              <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0 flex-1">
                                                  <div className="flex flex-wrap items-center gap-1">
                                                    <span className="text-xs font-bold text-[#0F766E] dark:text-[#8DD6BB] break-words">{asset.brand}</span>
                                                    <span className="text-[#27332F] dark:text-[#B8CCC3] dark:text-slate-600">/</span>
                                                    <span className="text-xs font-semibold text-slate-900 dark:text-[#F1F5F2] break-words">{asset.model}</span>
                                                  </div>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-1 justify-end shrink-0 max-w-[50%]">
                                                  <StatusBadge status={asset.status} />
                                                  <ConditionBadge condition={asset.condition} />
                                                </div>
                                              </div>

                                              {/* Badges: Ownership, Segment, Asset Type */}
                                              <div className="flex flex-wrap items-center gap-1.5">
                                                <OwnershipBadge ownership={asset.ownership} />
                                                <span
                                                  className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0"
                                                  style={{
                                                    backgroundColor: `${segmentColor}18`,
                                                    color: segmentColor,
                                                    border: `1px solid ${segmentColor}35`,
                                                  }}
                                                >
                                                  <span
                                                    className="w-1.5 h-1.5 rounded-full mr-1"
                                                    style={{ backgroundColor: segmentColor }}
                                                  />
                                                  {segmentName}
                                                </span>
                                                {asset.asset_type && (
                                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#DDF3EC] dark:bg-[#31584C]/40 text-[#0F766E] dark:text-[#8DD6BB] border border-[#BBE5D7] dark:border-[#0F766E]/20 shrink-0">
                                                    {asset.asset_type}
                                                  </span>
                                                )}
                                              </div>

                                              {/* Building / Plot / Area, Project, and Location Detail */}
                                              <div className="space-y-1">
                                                <div className="flex flex-wrap gap-1">
                                                  {asset.project && (
                                                    <div className="inline-flex items-center text-[11px] font-semibold text-[#0F766E] dark:text-[#8DD6BB] bg-[#DDF3EC] dark:bg-[#31584C]/50 border border-[#BBE5D7] dark:border-[#355047] px-2 py-0.5 rounded-md">
                                                      <FolderKanban className="w-3 h-3 mr-1 shrink-0" />
                                                      <span>Project: <strong>{asset.project.name}</strong></span>
                                                    </div>
                                                  )}
                                                  {asset.building && (
                                                    <div className="inline-flex items-center text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/80 px-2 py-0.5 rounded-md">
                                                      <Building className="w-3 h-3 mr-1 text-indigo-500 shrink-0" />
                                                      <span>Gedung: <strong className="text-indigo-900 dark:text-indigo-200">{asset.building}</strong></span>
                                                    </div>
                                                  )}
                                                </div>
                                                <div className="flex items-start text-[11px] text-[#718078] dark:text-[#829A8F] dark:text-[#829A8F]">
                                                  <Box className="w-3.5 h-3.5 mr-1.5 text-[#718078] dark:text-[#829A8F] dark:text-[#829A8F] shrink-0 mt-0.5" />
                                                  <span className="text-slate-700 dark:text-[#B8CCC3] font-medium break-words leading-snug">
                                                    {asset.building ? `Rak / Letak: ${asset.location_detail || 'Main Rack'}` : (asset.location_detail || 'Main Rack')}
                                                  </span>
                                                </div>
                                              </div>

                                            {/* Multi-SN List Display */}
                                            <div className="p-2 sm:p-2.5 rounded-lg bg-slate-50 dark:bg-[#172A27] border border-slate-200/80 dark:border-[#355047] space-y-1.5">
                                              <div className="flex items-center justify-between text-[11px] font-semibold text-[#718078] dark:text-[#829A8F] dark:text-[#829A8F] border-b border-slate-200/80 dark:border-[#355047] pb-1">
                                                <span>Daftar Serial Number ({snList.length}):</span>
                                                {snList.length > 3 && (
                                                  <button
                                                    type="button"
                                                    onClick={() => toggleExpandSN(asset.id)}
                                                    className="text-[#0F766E] dark:text-[#8DD6BB] hover:underline text-[10px]"
                                                  >
                                                    {isExpanded ? 'Sembunyikan' : `+${snList.length - 3} lainnya`}
                                                  </button>
                                                )}
                                              </div>

                                              <div className="space-y-1 max-h-32 overflow-y-auto">
                                                {displaySNs.map((sn, idx) => (
                                                  <div key={idx} className="flex items-center justify-between font-mono text-[11px] bg-white dark:bg-[#142522] px-2 py-0.5 rounded border border-slate-200/80 dark:border-[#355047] shadow-xs">
                                                    <span className="text-[#0F766E] dark:text-[#8DD6BB] font-semibold truncate max-w-[170px] sm:max-w-[180px]">{sn}</span>
                                                    <button
                                                      type="button"
                                                      onClick={(e) => handleCopySN(e, sn)}
                                                      className="p-0.5 text-[#718078] dark:text-[#829A8F] hover:text-[#0F766E] dark:hover:text-[#8DD6BB] transition-colors"
                                                      title="Copy SN ini"
                                                    >
                                                      {copiedSN === sn ? (
                                                        <Check className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
                                                      ) : (
                                                        <Copy className="w-3 h-3" />
                                                      )}
                                                    </button>
                                                  </div>
                                                ))}
                                              </div>
                                            </div>

                                            {/* Actions: QR, Mutasi, Edit/Delete */}
                                            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-900 text-xs">
                                              <div className="flex items-center space-x-2">
                                                <span className="text-[11px] text-[#718078] dark:text-[#829A8F] dark:text-[#829A8F]">
                                                  Jumlah: <strong className="text-slate-800 dark:text-[#F1F5F2]">{asset.unit_count} Unit</strong>
                                                </span>
                                                {asset.updated_at && (
                                                  <span className="text-[10px] text-[#718078] dark:text-[#829A8F] dark:text-[#829A8F] hidden sm:inline" title={`Terakhir diupdate: ${new Date(asset.updated_at).toLocaleString('id-ID')}`}>
                                                    • Update: {new Date(asset.updated_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                                  </span>
                                                )}
                                              </div>

                                              <div className="flex items-center space-x-1 shrink-0">
                                                {/* QR Print Button */}
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    onOpenQRCodeModal({
                                                      ...asset,
                                                      category: catGroup.category,
                                                      site: {
                                                        ...siteGroup.site,
                                                        branch: branchGroup.branch,
                                                      },
                                                    });
                                                  }}
                                                  className="px-2 py-1 rounded-lg bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 border border-purple-500/20 text-[11px] font-semibold flex items-center space-x-1 transition-all active:scale-95 shadow-sm"
                                                  title="Cetak Stiker QR Code"
                                                >
                                                  <QrCode className="w-3.5 h-3.5" />
                                                  <span>Cetak QR</span>
                                                </button>

                                                {!isAuditor && (
                                                  <>
                                                    {/* Mutasi Asset Button */}
                                                    <button
                                                      type="button"
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        onOpenTransferModal(asset);
                                                      }}
                                                      className="p-1.5 rounded-lg text-[#0F766E] dark:text-[#8DD6BB] hover:bg-[#DDF3EC] dark:bg-[#31584C]/40 transition-all active:scale-95"
                                                      title="Mutasi / Pindahkan Perangkat"
                                                    >
                                                      <ArrowRightLeft className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        onEditAsset({
                                                          ...asset,
                                                          category: catGroup.category,
                                                          site: {
                                                            ...siteGroup.site,
                                                            branch: branchGroup.branch,
                                                          },
                                                        });
                                                      }}
                                                      className="p-1.5 rounded-lg text-[#718078] dark:text-[#829A8F] hover:text-[#0F766E] dark:text-[#8DD6BB] hover:bg-[#EAE7DC] dark:hover:bg-[#2B4840] transition-all active:scale-95"
                                                      title="Edit Aset"
                                                    >
                                                      <Edit2 className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        onDeleteAsset(asset.id);
                                                      }}
                                                      className="p-1.5 rounded-lg text-[#718078] dark:text-[#829A8F] hover:text-rose-400 hover:bg-[#EAE7DC] dark:hover:bg-[#2B4840] transition-all active:scale-95"
                                                      title="Hapus Aset"
                                                    >
                                                      <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                  </>
                                                )}
                                              </div>
                                            </div>

                                            {asset.notes && (
                                              <div className="text-[11px] text-[#718078] dark:text-[#829A8F] italic bg-[#F8F7F2] dark:bg-[#142522]/80 border border-[#E4E5DC] dark:border-[#355047] p-2 rounded-lg whitespace-pre-wrap break-words leading-relaxed">
                                                "{asset.notes}"
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        );
                      })()}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })
      )}

      {/* Project Completion Form Print Modal */}
      <ProjectCompletionModal
        isOpen={Boolean(printingProject)}
        onClose={() => setPrintingProject(null)}
        project={printingProject}
        branches={branches}
      />
    </div>
  );
};

export default HierarchyView;
