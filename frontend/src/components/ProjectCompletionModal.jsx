import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Printer,
  FileCheck2,
  Settings,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Calendar,
  MapPin,
  Box,
  RotateCcw,
  Edit2,
} from 'lucide-react';
import { parseSNList } from './HierarchyView';

const KOP_STORAGE_KEY = 'samba_project_kop_config_v1';

const DEFAULT_KOP_CONFIG = {
  companyName: 'PT Media Cepat Indonesia',
  brandName: 'Rapid Network',
  companySubtitle: 'SAMBA ASSET Enterprise Management System',
  companyEmail: 'helpdesk@rapid.net.id',
  companyPhone: '(0283) 617 4011',
  companyWA: '0812-1474-5080',
  companyWebsite: 'https://rapid.net.id',
  pelaksanaInstansi: 'PT Media Cepat Indonesia',
  mengetahuiNama: 'Restu Hidayat',
  mengetahuiJabatan: 'Head Operasional (GA)',
  mengetahuiInstansi: 'PT Media Cepat Indonesia',
};

const loadSavedKopConfig = () => {
  try {
    const raw = localStorage.getItem(KOP_STORAGE_KEY);
    if (!raw) return DEFAULT_KOP_CONFIG;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_KOP_CONFIG, ...parsed };
  } catch {
    return DEFAULT_KOP_CONFIG;
  }
};

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatIndoDate = (dateStr) => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return dateStr;
  }
};

const ProjectCompletionModal = ({ isOpen, onClose, project, sites = [], branches = [] }) => {
  const [showEditPanel, setShowEditPanel] = useState(false);
  const [customLogoUrl, setCustomLogoUrl] = useState(null);

  const [docData, setDocData] = useState(() => ({
    ...loadSavedKopConfig(),
    docTitle: 'BERITA ACARA & FORMULIR PENYELESAIAN PROJECT',
    docNumber: '',
    dateStr: '',
    pelaksanaNama: '',
    pelaksanaJabatan: 'PIC / Tim Implementasi Teknis',
    penerimaNama: 'Nama PIC Mitra / Perwakilan',
    penerimaJabatan: 'PIC Lokasi / User',
    penerimaInstansi: 'Mitra / Penerima Manfaat',
    conclusionNotes: '',
  }));

  const updateDocFields = (patch) => {
    setDocData((prev) => {
      const next = { ...prev, ...patch };
      try {
        const kopToSave = {};
        Object.keys(DEFAULT_KOP_CONFIG).forEach((k) => {
          kopToSave[k] = next[k];
        });
        localStorage.setItem(KOP_STORAGE_KEY, JSON.stringify(kopToSave));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleResetKopDefault = () => {
    updateDocFields({ ...DEFAULT_KOP_CONFIG });
    setCustomLogoUrl(null);
  };

  // Collect all sites linked to this project
  const projectSites = useMemo(() => {
    if (!project) return [];
    const map = new Map();
    if (project.site) map.set(project.site.id, project.site);
    (project.sites || []).forEach((s) => map.set(s.id, s));
    if (project.site_id && !map.has(project.site_id)) {
      const found = sites.find((s) => s.id === project.site_id);
      if (found) map.set(found.id, found);
    }
    return Array.from(map.values());
  }, [project, sites]);

  const projectAssets = useMemo(() => project?.assets || [], [project]);
  const totalUnits = useMemo(
    () => projectAssets.reduce((sum, a) => sum + (Number(a.unit_count) || 1), 0),
    [projectAssets]
  );

  useEffect(() => {
    if (project && isOpen) {
      const now = new Date();
      const dateStr = project.end_date
        ? formatIndoDate(project.end_date)
        : now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      const codePart = project.project_code || `PRJ-${project.id}`;
      const docNumber = `BAPP/${codePart}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
      const firstPartner =
        projectSites[0]?.partner_name || projectSites[0]?.site_name || 'Mitra / Site Project';

      setDocData((prev) => ({
        ...prev,
        docNumber,
        dateStr,
        pelaksanaNama: project.pic_name || 'Tim Teknis Lapangan',
        penerimaInstansi: projectSites.length > 1 ? `${firstPartner} (+${projectSites.length - 1} Site)` : firstPartner,
        conclusionNotes:
          project.description ||
          'Seluruh pekerjaan instalasi, konfigurasi, dan pengujian perangkat telah diselesaikan dengan baik serta beroperasi normal.',
      }));
    }
  }, [project, isOpen, projectSites]);

  if (!isOpen || !project) return null;

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setCustomLogoUrl(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handlePrint = () => {
    const siteRowsHtml =
      projectSites.length > 0
        ? projectSites
            .map((s, idx) => {
              const branchObj = s.branch || branches.find((b) => b.id === s.branch_id);
              const assetCountInSite = projectAssets
                .filter((a) => a.site_id === s.id)
                .reduce((sum, a) => sum + (Number(a.unit_count) || 1), 0);
              return `
                <tr style="border-bottom:1px solid #E4E5DC;">
                  <td style="padding:6px 8px;border-right:1px solid #E4E5DC;text-align:center;font-weight:700;">${idx + 1}</td>
                  <td style="padding:6px 8px;border-right:1px solid #E4E5DC;font-weight:700;color:#183B3A;">${branchObj ? `${branchObj.name} (${branchObj.code})` : '-'}</td>
                  <td style="padding:6px 8px;border-right:1px solid #E4E5DC;"><strong>${s.partner_name}</strong> — ${s.site_name}</td>
                  <td style="padding:6px 8px;border-right:1px solid #E4E5DC;color:#52635B;">${s.address || '-'}</td>
                  <td style="padding:6px 8px;text-align:center;font-weight:700;">${assetCountInSite} Unit</td>
                </tr>`;
            })
            .join('')
        : `<tr><td colspan="5" style="padding:10px;text-align:center;color:#718078;font-style:italic;">Belum ada site spesifik yang ditautkan ke project ini.</td></tr>`;

    const assetRowsHtml =
      projectAssets.length > 0
        ? projectAssets
            .map((a, idx) => {
              const snList = parseSNList(a.serial_number);
              const snBadges =
                snList.length > 0
                  ? snList
                      .map(
                        (sn) =>
                          `<span style="font-family:monospace;font-size:8.5px;font-weight:700;background:#F4F2EB;color:#183B3A;padding:1px 5px;border-radius:4px;border:1px solid #E4E5DC;display:inline-block;margin:1px;">${sn}</span>`
                      )
                      .join('')
                  : '<span style="font-size:9px;color:#8A9890;font-style:italic;">-</span>';
              const siteObj = a.site || projectSites.find((s) => s.id === a.site_id);
              const siteLabel = siteObj ? `${siteObj.partner_name} (${siteObj.site_name})` : '-';
              return `
                <tr style="border-bottom:1px solid #E4E5DC;">
                  <td style="padding:6px 8px;border-right:1px solid #E4E5DC;text-align:center;font-weight:700;">${idx + 1}</td>
                  <td style="padding:6px 8px;border-right:1px solid #E4E5DC;">
                    <div style="font-weight:700;color:#183B3A;">${a.brand} ${a.model}</div>
                    <div style="font-size:9px;color:#718078;">Lokasi/Rak: ${a.building ? a.building + ' • ' : ''}${a.location_detail || 'Main Rack'}</div>
                    <div style="margin-top:3px;">${snBadges}</div>
                  </td>
                  <td style="padding:6px 8px;border-right:1px solid #E4E5DC;">${a.category?.name || '-'}</td>
                  <td style="padding:6px 8px;border-right:1px solid #E4E5DC;">${siteLabel}</td>
                  <td style="padding:6px 8px;border-right:1px solid #E4E5DC;text-align:center;font-weight:700;">${a.status || 'Aktif'}</td>
                  <td style="padding:6px 8px;text-align:center;font-weight:700;">${a.unit_count || 1} Unit</td>
                </tr>`;
            })
            .join('')
        : `<tr><td colspan="6" style="padding:10px;text-align:center;color:#718078;font-style:italic;">Belum ada perangkat/aset yang dikelompokkan ke project ini.</td></tr>`;

    const logoHeader = customLogoUrl
      ? `<img src="${customLogoUrl}" alt="Kop Surat" style="width:100%;max-height:90px;object-fit:contain;" />`
      : `
        <div style="background:#183B3A;color:white;padding:16px 26px;display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #D9A441;">
          <div>
            ${docData.companyName ? `<div style="font-size:9px;font-weight:700;letter-spacing:2px;color:#D9A441;text-transform:uppercase;">${escapeHtml(docData.companyName)}</div>` : ''}
            <div style="font-size:21px;font-weight:900;color:white;">${escapeHtml(docData.brandName || 'SAMBA ASSET')}</div>
            ${docData.companySubtitle ? `<div style="font-size:8.5px;color:#A8D3C8;margin-top:2px;">${escapeHtml(docData.companySubtitle)}</div>` : ''}
          </div>
          <div style="text-align:right;">
            <div style="font-size:10px;font-weight:800;color:#D9A441;letter-spacing:1px;text-transform:uppercase;">Formulir Resmi Project</div>
            <div style="font-size:8.5px;color:#DDF3EC;margin-top:3px;">✉ ${escapeHtml(docData.companyEmail)} &nbsp;|&nbsp; 📞 ${escapeHtml(docData.companyPhone)}</div>
            <div style="font-size:8.5px;color:#DDF3EC;">📱 ${escapeHtml(docData.companyWA)} &nbsp;|&nbsp; 🌐 ${escapeHtml(docData.companyWebsite)}</div>
          </div>
        </div>`;

    const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Penyelesaian Project - ${project.name}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: Arial, sans-serif; font-size: 10.5px; color: #27332F; background: #FFFFFF; }
    table { width: 100%; border-collapse: collapse; }
    th, td { vertical-align: top; }
    tr { page-break-inside: avoid; }
  </style>
</head>
<body>
  ${logoHeader}
  <div style="padding:18px 20px;">
    <div style="text-align:center;margin-bottom:14px;">
      <h1 style="font-size:13.5px;font-weight:900;text-decoration:underline;letter-spacing:1.2px;text-transform:uppercase;color:#183B3A;">${docData.docTitle}</h1>
      <p style="font-size:10.5px;font-family:monospace;color:#52635B;margin-top:3px;font-weight:700;">Nomor Dokumen: ${docData.docNumber}</p>
    </div>

    <!-- Metadata Ringkasan Project -->
    <table style="border:1px solid #E4E5DC;margin-bottom:14px;background:#F8F7F2;">
      <tr>
        <td style="padding:7px 10px;border-bottom:1px solid #E4E5DC;border-right:1px solid #E4E5DC;width:22%;font-weight:700;color:#52635B;">Nama Project</td>
        <td style="padding:7px 10px;border-bottom:1px solid #E4E5DC;border-right:1px solid #E4E5DC;width:33%;font-weight:800;color:#183B3A;">${project.name}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #E4E5DC;border-right:1px solid #E4E5DC;width:20%;font-weight:700;color:#52635B;">Kode / Kelompok</td>
        <td style="padding:7px 10px;border-bottom:1px solid #E4E5DC;width:25%;font-weight:700;">${project.project_code || '-'} • ${project.project_group || 'Umum'}</td>
      </tr>
      <tr>
        <td style="padding:7px 10px;border-bottom:1px solid #E4E5DC;border-right:1px solid #E4E5DC;font-weight:700;color:#52635B;">Tanggal Mulai</td>
        <td style="padding:7px 10px;border-bottom:1px solid #E4E5DC;border-right:1px solid #E4E5DC;font-weight:700;">${formatIndoDate(project.start_date)}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #E4E5DC;border-right:1px solid #E4E5DC;font-weight:700;color:#52635B;">Tanggal Selesai</td>
        <td style="padding:7px 10px;border-bottom:1px solid #E4E5DC;font-weight:700;color:#0F766E;">${formatIndoDate(project.end_date)}</td>
      </tr>
      <tr>
        <td style="padding:7px 10px;border-right:1px solid #E4E5DC;font-weight:700;color:#52635B;">PIC Pelaksana</td>
        <td style="padding:7px 10px;border-right:1px solid #E4E5DC;font-weight:700;">${docData.pelaksanaNama}</td>
        <td style="padding:7px 10px;border-right:1px solid #E4E5DC;font-weight:700;color:#52635B;">Status Project</td>
        <td style="padding:7px 10px;font-weight:800;color:#16845B;">${project.status || 'Selesai'} (${projectSites.length} Site • ${totalUnits} Unit)</td>
      </tr>
    </table>

    <!-- 1. Daftar Site Cakupan Project -->
    <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#183B3A;margin-bottom:5px;letter-spacing:0.5px;">I. Daftar Lokasi / Site Cakupan Project (${projectSites.length} Site)</div>
    <div style="border:1px solid #E4E5DC;border-radius:6px;overflow:hidden;margin-bottom:14px;">
      <table>
        <thead>
          <tr style="background:#F4F2EB;border-bottom:1px solid #E4E5DC;font-size:9px;text-transform:uppercase;color:#52635B;">
            <th style="padding:6px 8px;border-right:1px solid #E4E5DC;width:30px;text-align:center;">No</th>
            <th style="padding:6px 8px;border-right:1px solid #E4E5DC;width:140px;text-align:left;">Cabang</th>
            <th style="padding:6px 8px;border-right:1px solid #E4E5DC;text-align:left;">Mitra &amp; Nama Site</th>
            <th style="padding:6px 8px;border-right:1px solid #E4E5DC;text-align:left;">Alamat Lokasi</th>
            <th style="padding:6px 8px;width:70px;text-align:center;">Unit</th>
          </tr>
        </thead>
        <tbody>${siteRowsHtml}</tbody>
      </table>
    </div>

    <!-- 2. Daftar Perangkat / Aset yang Terpasang / Dikerjakan -->
    <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#183B3A;margin-bottom:5px;letter-spacing:0.5px;">II. Rincian Perangkat / Barang Terpasang (${projectAssets.length} Rekord • ${totalUnits} Unit)</div>
    <div style="border:1px solid #E4E5DC;border-radius:6px;overflow:hidden;margin-bottom:12px;">
      <table>
        <thead>
          <tr style="background:#F4F2EB;border-bottom:1px solid #E4E5DC;font-size:9px;text-transform:uppercase;color:#52635B;">
            <th style="padding:6px 8px;border-right:1px solid #E4E5DC;width:30px;text-align:center;">No</th>
            <th style="padding:6px 8px;border-right:1px solid #E4E5DC;text-align:left;">Perangkat, Lokasi &amp; Serial Number</th>
            <th style="padding:6px 8px;border-right:1px solid #E4E5DC;width:85px;text-align:left;">Kategori</th>
            <th style="padding:6px 8px;border-right:1px solid #E4E5DC;width:130px;text-align:left;">Site Penempatan</th>
            <th style="padding:6px 8px;border-right:1px solid #E4E5DC;width:65px;text-align:center;">Status</th>
            <th style="padding:6px 8px;width:65px;text-align:center;">Jumlah</th>
          </tr>
        </thead>
        <tbody>
          ${assetRowsHtml}
          <tr style="background:#F8F7F2;border-top:2px solid #183B3A;">
            <td colspan="5" style="padding:6px 8px;text-align:right;border-right:1px solid #E4E5DC;font-weight:800;font-size:9.5px;">TOTAL KESELURUHAN PERANGKAT PROJECT:</td>
            <td style="padding:6px 8px;text-align:center;font-weight:900;font-size:11px;color:#0F766E;">${totalUnits} Unit</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Catatan Hasil Pekerjaan -->
    <div style="border-left:3px solid #0F766E;background:#F8F7F2;padding:8px 12px;margin-bottom:16px;font-size:10px;line-height:1.5;">
      <strong style="color:#183B3A;">Catatan / Hasil Penyelesaian Pekerjaan:</strong><br/>
      ${docData.conclusionNotes}
    </div>

    <p style="font-size:10.5px;margin-bottom:18px;">
      Demikian Berita Acara &amp; Formulir Penyelesaian Project ini dibuat dengan sebenar-benarnya pada tanggal <strong>${docData.dateStr}</strong> untuk dipergunakan sebagaimana mestinya.
    </p>

    <!-- Kolom Tanda Tangan -->
    <table>
      <tr>
        <td style="width:33%;text-align:center;padding:0 8px;">
          <div style="font-weight:700;font-size:10px;">Pelaksana Pekerjaan (PIC),</div>
          <div style="font-size:9px;color:#718078;">${docData.pelaksanaInstansi}</div>
          <div style="height:54px;"></div>
          <div style="border-bottom:1px solid #27332F;width:80%;margin:0 auto 4px auto;"></div>
          <div style="font-weight:800;font-size:10px;">${docData.pelaksanaNama}</div>
          <div style="font-size:8.5px;color:#718078;">${docData.pelaksanaJabatan}</div>
        </td>
        <td style="width:33%;text-align:center;padding:0 8px;">
          <div style="font-weight:700;font-size:10px;">Mengetahui / Verifikator,</div>
          <div style="font-size:9px;color:#718078;">${docData.mengetahuiInstansi}</div>
          <div style="height:54px;"></div>
          <div style="border-bottom:1px solid #27332F;width:80%;margin:0 auto 4px auto;"></div>
          <div style="font-weight:800;font-size:10px;">${docData.mengetahuiNama}</div>
          <div style="font-size:8.5px;color:#718078;">${docData.mengetahuiJabatan}</div>
        </td>
        <td style="width:33%;text-align:center;padding:0 8px;">
          <div style="font-weight:700;font-size:10px;">Penerima Hasil / Mitra,</div>
          <div style="font-size:9px;color:#718078;">${docData.penerimaInstansi}</div>
          <div style="height:54px;"></div>
          <div style="border-bottom:1px solid #27332F;width:80%;margin:0 auto 4px auto;"></div>
          <div style="font-weight:800;font-size:10px;">${docData.penerimaNama}</div>
          <div style="font-size:8.5px;color:#718078;">${docData.penerimaJabatan}</div>
        </td>
      </tr>
    </table>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=900,height=750');
    if (win) {
      win.document.open();
      win.document.write(htmlContent);
      win.document.close();
    } else {
      alert('Pop-up diblokir browser. Izinkan pop-up untuk mencetak formulir.');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-[#142522]/75 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Bar */}
        <div className="p-4 bg-[#F8F7F2] dark:bg-[#142522] border-b border-[#E4E5DC] dark:border-[#355047] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-[#DDF3EC] dark:bg-[#31584C] text-[#0F766E] dark:text-[#8DD6BB] border border-[#BBE5D7] dark:border-[#355047]">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#27332F] dark:text-[#F1F5F2]">
                Formulir Penyelesaian Project: {project.name}
              </h3>
              <p className="text-[11px] text-[#718078] dark:text-[#829A8F]">
                Preview & Cetak Berita Acara Penyelesaian Pekerjaan resmi standar A4
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setShowEditPanel(!showEditPanel)}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#F4F2EB] dark:bg-[#223B35] dark:hover:bg-[#2B4840] text-[#27332F] dark:text-[#F1F5F2] border border-[#E4E5DC] dark:border-[#355047] text-xs font-semibold flex items-center space-x-1.5 transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#8DD6BB]" />
              <span>{showEditPanel ? 'Tutup Pengaturan' : 'Edit Penandatangan & Kop'}</span>
              {showEditPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#718078] hover:text-[#27332F] dark:hover:text-[#F1F5F2] hover:bg-[#EAE7DC] dark:hover:bg-[#2B4840] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Collapsible Edit Signatories & Kop Panel */}
        {showEditPanel && (
          <div className="p-4 bg-[#F8F7F2] dark:bg-[#142522]/80 border-b border-[#E4E5DC] dark:border-[#355047] space-y-3 max-h-[42vh] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[#0F766E] dark:text-[#8DD6BB] uppercase tracking-wider">
                Kustomisasi Kop Surat, Nama Brand & Penandatangan
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetKopDefault}
                  className="px-2.5 py-1 bg-white dark:bg-[#223B35] hover:bg-[#EAE7DC] text-[11px] font-semibold text-[#718078] dark:text-[#B8CCC3] rounded-lg border border-[#E4E5DC] dark:border-[#355047] flex items-center space-x-1"
                  title="Kembalikan nama Kop ke default Rapid Network"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Default</span>
                </button>
                {customLogoUrl && (
                  <button
                    type="button"
                    onClick={() => setCustomLogoUrl(null)}
                    className="px-2.5 py-1 bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 dark:text-rose-300 rounded-lg border border-rose-200 dark:border-rose-500/30"
                  >
                    Hapus Image Kop
                  </button>
                )}
                <label className="cursor-pointer px-3 py-1 bg-white dark:bg-[#223B35] hover:bg-[#EAE7DC] text-xs font-semibold text-[#27332F] dark:text-[#F1F5F2] rounded-lg border border-[#E4E5DC] dark:border-[#355047] flex items-center space-x-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#8DD6BB]" />
                  <span>{customLogoUrl ? 'Ganti Image Kop' : 'Upload Kop Surat (Opsional)'}</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>
            </div>

            {/* Custom Brand & Kop Header Settings */}
            <div className="p-3 rounded-xl bg-white dark:bg-[#1D332E] border border-[#BBE5D7] dark:border-[#355047] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#183B3A] dark:text-[#8DD6BB] uppercase tracking-wide">
                  Identitas Header / Kop Surat (Bisa Kustom Nama Sendiri)
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  {['Rapid Network', 'SAMBA Asset', 'Tim Infrastruktur'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateDocFields({ brandName: preset })}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors ${
                        docData.brandName === preset
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-[#F8F7F2] dark:bg-[#223B35] text-[#52635B] dark:text-[#B8CCC3] border-[#E4E5DC] dark:border-[#355047] hover:bg-[#DDF3EC]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-[#718078] dark:text-[#829A8F] block mb-1">
                    Nama Brand / Tulisan Besar Kop
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Nama Perusahaan / Tim Anda"
                    value={docData.brandName}
                    onChange={(e) => updateDocFields({ brandName: e.target.value })}
                    className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#718078] dark:text-[#829A8F] block mb-1">
                    Nama PT / Sub-Judul Atas
                  </label>
                  <input
                    type="text"
                    placeholder="Opsional (misal: PT ...)"
                    value={docData.companyName}
                    onChange={(e) => updateDocFields({ companyName: e.target.value })}
                    className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2.5 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#718078] dark:text-[#829A8F] block mb-1">
                    Tagline Kop (Saat Cetak)
                  </label>
                  <input
                    type="text"
                    placeholder="Keterangan singkat di bawah nama"
                    value={docData.companySubtitle}
                    onChange={(e) => updateDocFields({ companySubtitle: e.target.value })}
                    className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2.5 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-[#718078] dark:text-[#829A8F] block mb-1">Email Kop</label>
                  <input
                    type="text"
                    value={docData.companyEmail}
                    onChange={(e) => updateDocFields({ companyEmail: e.target.value })}
                    className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2 py-1 text-[11px] text-[#27332F] dark:text-[#F1F5F2]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#718078] dark:text-[#829A8F] block mb-1">Telepon</label>
                  <input
                    type="text"
                    value={docData.companyPhone}
                    onChange={(e) => updateDocFields({ companyPhone: e.target.value })}
                    className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2 py-1 text-[11px] text-[#27332F] dark:text-[#F1F5F2]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#718078] dark:text-[#829A8F] block mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={docData.companyWA}
                    onChange={(e) => updateDocFields({ companyWA: e.target.value })}
                    className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2 py-1 text-[11px] text-[#27332F] dark:text-[#F1F5F2]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#718078] dark:text-[#829A8F] block mb-1">Website</label>
                  <input
                    type="text"
                    value={docData.companyWebsite}
                    onChange={(e) => updateDocFields({ companyWebsite: e.target.value })}
                    className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2 py-1 text-[11px] text-[#27332F] dark:text-[#F1F5F2]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] font-bold text-[#718078] block mb-1">Judul Formulir</label>
                <input
                  type="text"
                  value={docData.docTitle}
                  onChange={(e) => setDocData({ ...docData, docTitle: e.target.value })}
                  className="w-full bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2.5 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[#718078] block mb-1">Nomor Dokumen</label>
                <input
                  type="text"
                  value={docData.docNumber}
                  onChange={(e) => setDocData({ ...docData, docNumber: e.target.value })}
                  className="w-full bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2.5 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[#718078] block mb-1">Tanggal Pengesahan</label>
                <input
                  type="text"
                  value={docData.dateStr}
                  onChange={(e) => setDocData({ ...docData, dateStr: e.target.value })}
                  className="w-full bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2.5 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] space-y-1.5">
                <span className="font-bold text-[#27332F] dark:text-[#F1F5F2] block">Pelaksana Pekerjaan (PIC):</span>
                <input
                  type="text"
                  placeholder="Nama PIC"
                  value={docData.pelaksanaNama}
                  onChange={(e) => setDocData({ ...docData, pelaksanaNama: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  placeholder="Jabatan"
                  value={docData.pelaksanaJabatan}
                  onChange={(e) => setDocData({ ...docData, pelaksanaJabatan: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  placeholder="Instansi / Perusahaan"
                  value={docData.pelaksanaInstansi}
                  onChange={(e) => updateDocFields({ pelaksanaInstansi: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-xs"
                />
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] space-y-1.5">
                <span className="font-bold text-[#27332F] dark:text-[#F1F5F2] block">Mengetahui / Verifikator:</span>
                <input
                  type="text"
                  placeholder="Nama"
                  value={docData.mengetahuiNama}
                  onChange={(e) => updateDocFields({ mengetahuiNama: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  placeholder="Jabatan"
                  value={docData.mengetahuiJabatan}
                  onChange={(e) => updateDocFields({ mengetahuiJabatan: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  placeholder="Instansi / Perusahaan"
                  value={docData.mengetahuiInstansi}
                  onChange={(e) => updateDocFields({ mengetahuiInstansi: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-xs"
                />
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] space-y-1.5">
                <span className="font-bold text-[#27332F] dark:text-[#F1F5F2] block">Penerima / Mitra:</span>
                <input
                  type="text"
                  placeholder="Nama Mitra/PIC"
                  value={docData.penerimaNama}
                  onChange={(e) => setDocData({ ...docData, penerimaNama: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  placeholder="Jabatan Penerima"
                  value={docData.penerimaJabatan}
                  onChange={(e) => setDocData({ ...docData, penerimaJabatan: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  placeholder="Instansi/Site"
                  value={docData.penerimaInstansi}
                  onChange={(e) => setDocData({ ...docData, penerimaInstansi: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#718078] block mb-1">Catatan Hasil Penyelesaian</label>
              <textarea
                rows="2"
                value={docData.conclusionNotes}
                onChange={(e) => setDocData({ ...docData, conclusionNotes: e.target.value })}
                className="w-full bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg px-2.5 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2]"
              />
            </div>
          </div>
        )}

        {/* Document Visual Preview */}
        <div className="p-4 sm:p-6 bg-[#F4F2EB] dark:bg-[#172A27] max-h-[60vh] overflow-y-auto">
          <div className="max-w-3xl mx-auto bg-white text-[#27332F] rounded-xl border border-[#E4E5DC] shadow-md overflow-hidden">
            {/* Kop Surat Preview */}
            {customLogoUrl ? (
              <div className="bg-white border-b border-[#E4E5DC] p-2">
                <img src={customLogoUrl} alt="Kop Surat Custom" className="w-full max-h-[90px] object-contain mx-auto" />
              </div>
            ) : (
              <div className="bg-[#183B3A] text-white px-6 py-4 flex items-center justify-between border-b-[3px] border-[#D9A441]">
                <div>
                  {docData.companyName && (
                    <div className="text-[9px] font-bold uppercase tracking-widest text-[#D9A441]">{docData.companyName}</div>
                  )}
                  <div className="flex items-center space-x-2">
                    <span className="text-lg font-black">{docData.brandName || 'SAMBA ASSET'}</span>
                    <button
                      type="button"
                      onClick={() => setShowEditPanel(true)}
                      className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[9px] font-semibold text-[#DDF3EC] transition-colors"
                      title="Klik untuk kustom nama brand / kop surat"
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                      <span>Kustom</span>
                    </button>
                  </div>
                </div>
                <div className="text-right text-[10px] text-[#DDF3EC]">
                  <div className="font-bold text-[#D9A441] uppercase">Formulir Penyelesaian Project</div>
                  <div>{docData.docNumber}</div>
                </div>
              </div>
            )}

            <div className="p-5 sm:p-6 space-y-4 text-xs">
              <div className="text-center">
                <h4 className="font-black text-sm text-[#183B3A] underline uppercase">{docData.docTitle}</h4>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-xl bg-[#F8F7F2] border border-[#E4E5DC]">
                <div>
                  <span className="text-[10px] text-[#718078] block">Project</span>
                  <strong className="text-[#183B3A]">{project.name}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#718078] block">Tanggal Mulai</span>
                  <strong className="flex items-center space-x-1">
                    <Calendar className="w-3 h-3 text-[#0F766E]" />
                    <span>{formatIndoDate(project.start_date)}</span>
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#718078] block">Tanggal Selesai</span>
                  <strong className="flex items-center space-x-1 text-[#0F766E]">
                    <Calendar className="w-3 h-3" />
                    <span>{formatIndoDate(project.end_date)}</span>
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#718078] block">Cakupan</span>
                  <strong>{projectSites.length} Site • {totalUnits} Unit</strong>
                </div>
              </div>

              {/* Site List Preview */}
              <div>
                <div className="text-[11px] font-bold text-[#183B3A] uppercase mb-1.5 flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>Daftar Site Cakupan ({projectSites.length})</span>
                </div>
                <div className="border border-[#E4E5DC] rounded-lg overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-[#F4F2EB] text-[#718078] uppercase text-[9px]">
                      <tr>
                        <th className="p-2">Cabang</th>
                        <th className="p-2">Mitra & Site</th>
                        <th className="p-2">Alamat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E5DC]">
                      {projectSites.length === 0 ? (
                        <tr><td colSpan={3} className="p-3 text-center text-[#718078] italic">Belum ada site tertaut.</td></tr>
                      ) : projectSites.map((s) => (
                        <tr key={s.id}>
                          <td className="p-2 font-semibold text-[#0F766E]">{s.branch?.name || '-'}</td>
                          <td className="p-2 font-bold">{s.partner_name} — {s.site_name}</td>
                          <td className="p-2 text-[#718078]">{s.address || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Assets List Preview */}
              <div>
                <div className="text-[11px] font-bold text-[#183B3A] uppercase mb-1.5 flex items-center space-x-1">
                  <Box className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>Barang / Perangkat Terpasang ({projectAssets.length} Rekord • {totalUnits} Unit)</span>
                </div>
                <div className="border border-[#E4E5DC] rounded-lg overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-[#F4F2EB] text-[#718078] uppercase text-[9px]">
                      <tr>
                        <th className="p-2">Perangkat</th>
                        <th className="p-2">Kategori</th>
                        <th className="p-2">Site</th>
                        <th className="p-2 text-center">Unit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E5DC]">
                      {projectAssets.length === 0 ? (
                        <tr><td colSpan={4} className="p-3 text-center text-[#718078] italic">Belum ada perangkat/barang tertaut ke project ini.</td></tr>
                      ) : projectAssets.map((a) => (
                        <tr key={a.id}>
                          <td className="p-2">
                            <div className="font-bold">{a.brand} {a.model}</div>
                            <div className="text-[10px] font-mono text-[#718078] truncate max-w-[220px]">SN: {a.serial_number}</div>
                          </td>
                          <td className="p-2">{a.category?.name || '-'}</td>
                          <td className="p-2">{a.site?.site_name || '-'}</td>
                          <td className="p-2 text-center font-bold">{a.unit_count || 1} Unit</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Print Action */}
        <div className="p-4 bg-[#F8F7F2] dark:bg-[#142522] border-t border-[#E4E5DC] dark:border-[#355047] flex items-center justify-between">
          <span className="text-[11px] text-[#718078] dark:text-[#829A8F]">
            Format kertas A4 Portrait siap cetak atau Save as PDF.
          </span>
          <div className="flex items-center space-x-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white hover:bg-[#EAE7DC] dark:bg-[#223B35] dark:hover:bg-[#2B4840] text-[#27332F] dark:text-[#B8CCC3] border border-[#E4E5DC] dark:border-[#355047] text-xs font-semibold"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs flex items-center space-x-2 shadow-md shadow-[#0F766E]/20 transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Formulir Penyelesaian / PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectCompletionModal;
