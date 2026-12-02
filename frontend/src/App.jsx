import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import QuickActionsBar from './components/QuickActionsBar';
import StatsOverview from './components/StatsOverview';
import HierarchyView from './components/HierarchyView';
import AssetTable from './components/AssetTable';
import AssetModal from './components/AssetModal';
import BranchManager from './components/BranchManager';
import SiteManager from './components/SiteManager';
import CategoryManager from './components/CategoryManager';
import SegmentManager from './components/SegmentManager';
import UserManager from './components/UserManager';
import UserDirectoryView from './components/UserDirectoryView';
import LoginModal from './components/LoginModal';
import QRCodeModal from './components/QRCodeModal';
import QRScannerModal from './components/QRScannerModal';
import TransferModal from './components/TransferModal';
import BASTModal from './components/BASTModal';
import TransferHistory from './components/TransferHistory';
import AuditLogView from './components/AuditLogView';
import ImportAssetModal from './components/ImportAssetModal';
import MissingSNTracker from './components/MissingSNTracker';
import OfficeAssetManager from './components/OfficeAssetManager';
import ProjectManager, { ProjectFormModal } from './components/ProjectManager';
import ProfileManager from './components/ProfileManager';
import UpdateAnnouncementModal, { CURRENT_APP_VERSION } from './components/UpdateAnnouncementModal';

import {
  getProfile,
  getStats,
  getHierarchy,
  getBranches,
  getSites,
  getProjects,
  getCategories,
  getSegments,
  getAssets,
  deleteAsset,
  getUsers,
  getUserDirectory,
} from './api';

function App() {
  // Auth State
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      localStorage.removeItem('user');
      return null;
    }
  });

  // Theme State: 'light' (default) or 'dark'
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('theme') || 'light';
    } catch {
      return 'light';
    }
  });

  // System Update Announcement Modal State (triggered once per major version per user)
  const [showUpdateModal, setShowUpdateModal] = useState(() => {
    try {
      const lastSeenVersion = localStorage.getItem('samba_seen_version');
      return lastSeenVersion !== CURRENT_APP_VERSION;
    } catch {
      return false;
    }
  });

  const handleDismissUpdateModal = () => {
    try {
      localStorage.setItem('samba_seen_version', CURRENT_APP_VERSION);
    } catch {}
    setShowUpdateModal(false);
  };

  // Sync theme class to <html> root element
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('theme', theme);
    } catch (err) {
      console.error('Gagal menyimpan tema:', err);
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Active Navigation Tab: 'hierarchy', 'master', 'transfers', 'audit', 'users', 'branches', 'sites', 'categories'
  const [activeTab, setActiveTab] = useState('hierarchy');

  // Sidebar States
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleSidebarCollapse = (val) => {
    setSidebarCollapsed((prev) => {
      const next = typeof val === 'boolean' ? val : !prev;
      try {
        localStorage.setItem('sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Filter States
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSegment, setSelectedSegment] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedOwnership, setSelectedOwnership] = useState('');
  const [filterMissingSN, setFilterMissingSN] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Data States
  const [stats, setStats] = useState(null);
  const [hierarchy, setHierarchy] = useState([]);
  const [branches, setBranches] = useState([]);
  const [sites, setSites] = useState([]);
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [segments, setSegments] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [userDirectory, setUserDirectory] = useState([]);
  const [assetsData, setAssetsData] = useState({ data: [], total: 0, page: 1, limit: 10, total_pages: 1 });

  // Pagination State for Master Asset Table
  const [currentPage, setCurrentPage] = useState(1);

  // Modal States
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [assetDefaultSiteId, setAssetDefaultSiteId] = useState('');
  const [assetDefaultProjectId, setAssetDefaultProjectId] = useState('');

  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [projectDefaultSiteId, setProjectDefaultSiteId] = useState('');

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const [isQRCodeModalOpen, setIsQRCodeModalOpen] = useState(false);
  const [selectedQRAsset, setSelectedQRAsset] = useState(null);

  const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);

  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferAsset, setTransferAsset] = useState(null);

  const [isBASTModalOpen, setIsBASTModalOpen] = useState(false);
  const [bastTransfer, setBastTransfer] = useState(null);
  const [bastAsset, setBastAsset] = useState(null);

  const [loading, setLoading] = useState(false);

  // Load User Profile if token exists
  useEffect(() => {
    if (token && !user) {
      getProfile()
        .then((u) => {
          setUser(u);
        })
        .catch(() => {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setToken(null);
          setUser(null);
        });
    }
  }, [token, user]);

  const handleLoginSuccess = (loggedInUser) => {
    // Token is already saved to localStorage by LoginModal
    setToken(localStorage.getItem('token'));
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  const handleProfileUpdated = (loginRespData) => {
    if (loginRespData?.token) {
      localStorage.setItem('token', loginRespData.token);
      setToken(loginRespData.token);
    }
    if (loginRespData?.user) {
      localStorage.setItem('user', JSON.stringify(loginRespData.user));
      setUser(loginRespData.user);
    }
  };

  const isSuperUser = user?.role === 'Super User' || user?.username === 'admin';
  const isSuperAdmin = user?.role === 'Super Admin' || isSuperUser;

  // Enforce branch filter automatically for branch-assigned users (e.g. Branch Admin)
  useEffect(() => {
    if (user?.branch_id && !isSuperAdmin) {
      setSelectedBranch(String(user.branch_id));
    }
  }, [user, isSuperAdmin]);

  // Safeguard: Automatically redirect to hierarchy if a non-super-user attempts to open users tab
  useEffect(() => {
    if (activeTab === 'users' && !isSuperUser) {
      setActiveTab('hierarchy');
    }
  }, [activeTab, isSuperUser]);

  // Fetch Stats Data (scoped to selectedBranch or National)
  const fetchStats = useCallback(async () => {
    try {
      const data = await getStats(selectedBranch);
      setStats(data);
    } catch (err) {
      console.error('Gagal mengambil statistik dashboard:', err);
    }
  }, [selectedBranch]);

  // Fetch Master Data Lists (Branches, Sites, Categories, Segments, Users, Projects)
  const fetchMasterData = useCallback(async () => {
    try {
      const results = await Promise.allSettled([
        getBranches(),
        getSites(),
        getCategories(),
        getSegments(),
        isSuperUser ? getUsers().catch(() => []) : Promise.resolve([]),
        getProjects().catch(() => []),
        getUserDirectory().catch(() => []),
      ]);

      if (results[0].status === 'fulfilled' && Array.isArray(results[0].value)) {
        setBranches(results[0].value);
      }
      if (results[1].status === 'fulfilled' && Array.isArray(results[1].value)) {
        setSites(results[1].value);
      }
      if (results[2].status === 'fulfilled' && Array.isArray(results[2].value)) {
        setCategories(results[2].value);
      }
      if (results[3].status === 'fulfilled' && Array.isArray(results[3].value)) {
        setSegments(results[3].value);
      }
      if (results[4].status === 'fulfilled' && Array.isArray(results[4].value)) {
        setUsersList(results[4].value);
      }
      if (results[5].status === 'fulfilled' && Array.isArray(results[5].value)) {
        setProjects(results[5].value);
      }
      if (results[6].status === 'fulfilled' && Array.isArray(results[6].value)) {
        setUserDirectory(results[6].value);
      }
    } catch (err) {
      console.error('Gagal mengambil data master:', err);
    }
  }, [isSuperUser]);

  // Fetch Hierarchy Tree
  const fetchHierarchyData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getHierarchy(selectedBranch);
      setHierarchy(data || []);
    } catch (err) {
      console.error('Gagal mengambil data hirarki:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedBranch]);

  // Fetch Assets Page Data (Master Table)
  const fetchAssetsTableData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: 10,
        q: searchQuery,
        branch_id: selectedBranch,
        category_id: selectedCategory,
        segment_id: selectedSegment,
        status: selectedStatus,
        ownership: selectedOwnership,
        missing_sn: filterMissingSN || undefined,
      };
      const res = await getAssets(params);
      setAssetsData(res);
    } catch (err) {
      console.error('Gagal mengambil data master aset:', err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery, selectedBranch, selectedCategory, selectedSegment, selectedStatus, selectedOwnership, filterMissingSN]);

  // Global Data Refresh Trigger
  const refreshAllData = useCallback(() => {
    fetchStats();
    fetchMasterData();
    fetchHierarchyData();
    fetchAssetsTableData();
  }, [fetchStats, fetchMasterData, fetchHierarchyData, fetchAssetsTableData]);

  // Reset pagination to page 1 whenever search query or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedBranch, selectedCategory, selectedSegment, selectedStatus, selectedOwnership, filterMissingSN]);

  // Effect Trigger on Filter & Tab Changes
  useEffect(() => {
    if (token) {
      refreshAllData();
    }
  }, [token, activeTab, selectedBranch, selectedCategory, selectedSegment, selectedStatus, selectedOwnership, searchQuery, currentPage, refreshAllData]);

  // Handlers for Asset Modals
  const handleOpenCreateAssetModal = (assetOrNull = null, defaultSiteId = '', defaultProjectId = '') => {
    setEditingAsset(assetOrNull && assetOrNull.id ? assetOrNull : null);
    setAssetDefaultSiteId(typeof defaultSiteId === 'string' || typeof defaultSiteId === 'number' ? String(defaultSiteId) : '');
    setAssetDefaultProjectId(typeof defaultProjectId === 'string' || typeof defaultProjectId === 'number' ? String(defaultProjectId) : '');
    setIsAssetModalOpen(true);
  };

  const handleOpenProjectModal = (proj = null, defaultSiteId = '') => {
    setEditingProject(proj);
    setProjectDefaultSiteId(defaultSiteId || '');
    setIsProjectModalOpen(true);
  };

  const handleOpenEditAssetModal = (asset) => {
    setEditingAsset(asset);
    setIsAssetModalOpen(true);
  };

  const handleDeleteAsset = async (assetId) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus data aset ini?')) return;
    try {
      await deleteAsset(assetId);
      refreshAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Gagal menghapus aset.');
    }
  };

  const handleOpenQRCodeModal = (asset) => {
    setSelectedQRAsset(asset);
    setIsQRCodeModalOpen(true);
  };

  const handleOpenTransferModal = (asset) => {
    setTransferAsset(asset);
    setIsTransferModalOpen(true);
  };

  const handleOpenBASTModal = (transferOrAsset) => {
    if (transferOrAsset.reference_no) {
      setBastTransfer(transferOrAsset);
      setBastAsset(null);
    } else {
      setBastAsset(transferOrAsset);
      setBastTransfer(null);
    }
    setIsBASTModalOpen(true);
  };

  // If not logged in, render Login Dialog
  if (!token) {
    return <LoginModal isOpen={true} onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-[#F4F2EB] text-[#27332F] dark:bg-[#172A27] dark:text-[#F1F5F2] font-sans antialiased selection:bg-[#0F766E] selection:text-white transition-colors duration-200">
      {/* Collapsible Left Sidebar (260px / 76px) */}
      <Sidebar
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        collapsed={sidebarCollapsed}
        setCollapsed={toggleSidebarCollapse}
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
        missingSNStats={{
          sites: stats?.missing_sn_sites,
          assets: stats?.missing_sn_assets,
        }}
        projectStats={{
          total: stats?.total_projects || 0,
          completed: stats?.completed_projects || 0,
        }}
      />

      {/* Main Column Wrapper with exact matching padding */}
      <div
        className={`flex flex-col min-h-screen transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[260px]'
        }`}
      >
        {/* Enterprise Topbar */}
        <Topbar
          user={user}
          theme={theme}
          toggleTheme={toggleTheme}
          onLogout={handleLogout}
          activeTab={activeTab}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedBranch={selectedBranch}
          onOpenAssetModal={handleOpenCreateAssetModal}
          onOpenImportModal={() => setIsImportModalOpen(true)}
          onOpenQRScannerModal={() => setIsQRScannerOpen(true)}
          onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          onOpenProfile={() => setActiveTab('profile')}
        />

        {/* Main Content Area */}
        <main className="flex-1 w-full px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
          {/* Quick Actions Bar */}
          <QuickActionsBar
            user={user}
            selectedBranch={selectedBranch}
            onOpenAssetModal={handleOpenCreateAssetModal}
            onOpenProjectModal={handleOpenProjectModal}
            onOpenImportModal={() => setIsImportModalOpen(true)}
            onOpenQRScannerModal={() => setIsQRScannerOpen(true)}
            onRefresh={refreshAllData}
            loading={loading}
          />

          {/* Dashboard Key Metrics Banner (Aset Nasional / Mitra) */}
          {activeTab !== 'office_assets' && (
            <StatsOverview
              stats={stats}
              selectedBranch={selectedBranch}
              branches={branches}
              user={user}
              onOpenMissingSNTracker={() => setActiveTab('missing_sn')}
              onNavigateTab={setActiveTab}
            />
          )}

        {/* Tab 1: 4-Level Hierarchy View */}
        {activeTab === 'hierarchy' && (
          <HierarchyView
            user={user}
            hierarchy={hierarchy}
            branches={branches}
            segments={segments}
            selectedBranch={selectedBranch}
            setSelectedBranch={setSelectedBranch}
            selectedSegment={selectedSegment}
            setSelectedSegment={setSelectedSegment}
            selectedOwnership={selectedOwnership}
            setSelectedOwnership={setSelectedOwnership}
            onEditAsset={handleOpenEditAssetModal}
            onDeleteAsset={handleDeleteAsset}
            onOpenQRCodeModal={handleOpenQRCodeModal}
            onOpenTransferModal={handleOpenTransferModal}
            onOpenProjectModal={handleOpenProjectModal}
            onRefresh={refreshAllData}
            searchQuery={searchQuery}
          />
        )}

        {/* Tab 2: Master Asset Grid Table */}
        {activeTab === 'master' && (
          <AssetTable
            user={user}
            assets={assetsData.data || []}
            total={assetsData.total || 0}
            page={assetsData.page || 1}
            limit={assetsData.limit || 10}
            totalPages={assetsData.total_pages || 1}
            onPageChange={(newPage) => setCurrentPage(newPage)}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedBranch={selectedBranch}
            setSelectedBranch={setSelectedBranch}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            selectedSegment={selectedSegment}
            setSelectedSegment={setSelectedSegment}
            selectedStatus={selectedStatus}
            setSelectedStatus={setSelectedStatus}
            selectedOwnership={selectedOwnership}
            setSelectedOwnership={setSelectedOwnership}
            filterMissingSN={filterMissingSN}
            setFilterMissingSN={setFilterMissingSN}
            branches={branches}
            categories={categories}
            segments={segments}
            onEditAsset={handleOpenEditAssetModal}
            onDeleteAsset={handleDeleteAsset}
            onOpenQRCodeModal={handleOpenQRCodeModal}
            onOpenTransferModal={handleOpenTransferModal}
          />
        )}

        {/* Tab: Daftar & Pengelompokan Project */}
        {activeTab === 'projects' && (
          <ProjectManager
            projects={projects}
            sites={sites}
            branches={branches}
            selectedBranch={selectedBranch}
            setSelectedBranch={setSelectedBranch}
            user={user}
            onOpenProjectModal={handleOpenProjectModal}
            onOpenAssetModal={handleOpenCreateAssetModal}
            onRefresh={refreshAllData}
          />
        )}

        {/* Tab: Pelacak Site & Mitra Tanpa Serial Number */}
        {activeTab === 'missing_sn' && (
          <MissingSNTracker
            user={user}
            branches={branches}
            selectedBranch={selectedBranch}
            setSelectedBranch={setSelectedBranch}
            onEditAsset={handleOpenEditAssetModal}
          />
        )}

        {/* Tab: Aset Internal Perusahaan (Kantor Pusat, Cabang & Unit) */}
        {activeTab === 'office_assets' && (
          <OfficeAssetManager
            user={user}
            branches={branches}
            onOpenQRCodeModal={handleOpenQRCodeModal}
          />
        )}

        {/* Tab 3: Asset Transfer & Mutation History */}
        {activeTab === 'transfers' && (
          <TransferHistory
            onOpenBASTModal={(transfer) => handleOpenBASTModal(transfer)}
          />
        )}

        {/* Tab 4: System Audit Trail Log & Edit History (Semua User dapat melihat riwayat & profil pengubah) */}
        {activeTab === 'audit' && (
          <AuditLogView user={user} usersDirectory={userDirectory} />
        )}

        {/* Tab 5: User Management RBAC (Super User Only - Khusus Pembuat / Owner / Developer) */}
        {activeTab === 'users' && isSuperUser && (
          <UserManager users={usersList} branches={branches} onRefresh={refreshAllData} />
        )}

        {/* Tab 5b: Read-Only User Directory (Semua Akun dapat melihat daftar pengguna SAMBA) */}
        {activeTab === 'user_directory' && (
          <UserDirectoryView users={userDirectory} currentUser={user} onRefresh={refreshAllData} />
        )}

        {/* Level 1: Branch Management */}
        {activeTab === 'branches' && isSuperAdmin && (
          <BranchManager branches={branches} onRefresh={refreshAllData} />
        )}

        {/* Level 2: Site Management (Super Admin & Branch Admin) */}
        {activeTab === 'sites' && (isSuperAdmin || user?.role === 'Branch Admin') && (
          <SiteManager
            sites={sites}
            branches={branches}
            user={user}
            onRefresh={refreshAllData}
            onOpenProjectModal={handleOpenProjectModal}
          />
        )}

        {/* Level 3: Category Management (Super Admin & Branch Admin) */}
        {activeTab === 'categories' && (isSuperAdmin || user?.role === 'Branch Admin') && (
          <CategoryManager categories={categories} user={user} onRefresh={refreshAllData} />
        )}

        {/* Segment Management */}
        {activeTab === 'segments' && isSuperAdmin && (
          <SegmentManager segments={segments} onRefresh={refreshAllData} />
        )}

        {/* User Profile Management (Username, Avatar, Request Reset Password) */}
        {activeTab === 'profile' && (
          <ProfileManager user={user} onProfileUpdated={handleProfileUpdated} />
        )}
      </main>
      </div>

      {/* Asset CRUD Form Modal */}
      <AssetModal
        isOpen={isAssetModalOpen}
        onClose={() => setIsAssetModalOpen(false)}
        asset={editingAsset}
        sites={sites}
        branches={branches}
        selectedBranch={selectedBranch}
        defaultSiteId={assetDefaultSiteId}
        defaultProjectId={assetDefaultProjectId}
        projects={projects}
        categories={categories}
        segments={segments}
        onSaveSuccess={refreshAllData}
      />

      {/* Bulk Spreadsheet / CSV Import Modal */}
      <ImportAssetModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        sites={sites}
        branches={branches}
        user={user}
        onImportSuccess={refreshAllData}
      />

      {/* Printable QR Code Sticker Modal */}
      <QRCodeModal
        isOpen={isQRCodeModalOpen}
        onClose={() => setIsQRCodeModalOpen(false)}
        asset={selectedQRAsset}
        branches={branches}
      />

      {/* Live Web Camera QR Scanner Modal */}
      <QRScannerModal
        isOpen={isQRScannerOpen}
        onClose={() => setIsQRScannerOpen(false)}
        onScanResult={(scannedSN) => setSearchQuery(scannedSN)}
      />

      {/* Asset Transfer & Mutation Modal */}
      <TransferModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        asset={transferAsset}
        sites={sites}
        onTransferSuccess={refreshAllData}
      />

      {/* Printable BAST PDF Document Modal */}
      <BASTModal
        isOpen={isBASTModalOpen}
        onClose={() => setIsBASTModalOpen(false)}
        transfer={bastTransfer}
        asset={bastAsset}
      />

      {/* Project CRUD Modal */}
      <ProjectFormModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        project={editingProject}
        defaultSiteId={projectDefaultSiteId}
        sites={sites}
        branches={branches}
        existingGroups={Array.from(new Set(projects.map((p) => p.project_group).filter(Boolean)))}
        onSaveSuccess={refreshAllData}
      />

      {/* Major Release Announcement Modal (v3.0) */}
      <UpdateAnnouncementModal
        isOpen={showUpdateModal}
        onClose={handleDismissUpdateModal}
      />
    </div>
  );
}

export default App;
