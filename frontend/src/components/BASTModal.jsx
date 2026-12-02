import React, { useState, useEffect } from 'react';
import { X, Printer, FileText, Settings, ChevronDown, ChevronUp, Image as ImageIcon, RotateCcw } from 'lucide-react';
import { parseSNList } from './HierarchyView';

const BAST_KOP_STORAGE_KEY = 'samba_bast_kop_config_v1';

const DEFAULT_BAST_KOP = {
  companyName: 'PT Media Cepat Indonesia',
  brandName: 'Rapid Network',
  companyEmail: 'helpdesk@rapid.net.id',
  companyPhone: '(0283) 617 4011',
  companyWA: '0812-1474-5080',
  companyInstagram: '@rapidnetwork.id',
  companyWebsite: 'https://rapid.net.id',
  companyAddress: 'Jl. Anggrek No. 91F, RT 02 RW 05, Gandasuli, Kab. Brebes - 52215',
  pemberiInstansi: 'PT Media Cepat Indonesia',
  mengetahuiNama: 'Restu Hidayat',
  mengetahuiJabatan: 'Head Operasional (GA)',
  mengetahuiInstansi: 'PT Media Cepat Indonesia',
};

const loadSavedBastKop = () => {
  try {
    const raw = localStorage.getItem(BAST_KOP_STORAGE_KEY);
    if (!raw) return DEFAULT_BAST_KOP;
    return { ...DEFAULT_BAST_KOP, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_BAST_KOP;
  }
};

const BASTModal = ({ isOpen, onClose, transfer, asset }) => {
  const [showEditPanel, setShowEditPanel] = useState(false);
  const [customLogoUrl, setCustomLogoUrl] = useState(null);

  const [bastData, setBastData] = useState(() => ({
    ...loadSavedBastKop(),
    refNo: '',
    dateStr: '',
    pemberiNama: 'Moh Kevin Hidayat',
    pemberiJabatan: 'Branch Manager Infrastruktur',
    penerimaNama: 'Nama PIC',
    penerimaJabatan: 'PIC',
    penerimaInstansi: 'Mitra / Site Target',
    notes: 'Pengujian dengan mencoba di site lain yang menggunakan bandwith lebih kecil',
  }));

  const updateBastFields = (patch) => {
    setBastData((prev) => {
      const next = { ...prev, ...patch };
      try {
        const kopToSave = {};
        Object.keys(DEFAULT_BAST_KOP).forEach((k) => {
          kopToSave[k] = next[k];
        });
        localStorage.setItem(BAST_KOP_STORAGE_KEY, JSON.stringify(kopToSave));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleResetBastKop = () => {
    updateBastFields({ ...DEFAULT_BAST_KOP });
    setCustomLogoUrl(null);
  };

  useEffect(() => {
    if (transfer) {
      const formattedDate = new Date(transfer.transfer_date || transfer.created_at).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      setBastData((prev) => ({
        ...prev,
        refNo: transfer.reference_no,
        dateStr: formattedDate,
        penerimaInstansi: transfer.to_site?.partner_name || transfer.to_site?.site_name || 'Mitra Site',
        penerimaNama: 'Nama PIC',
        notes: transfer.reason || 'Perangkat dalam keadaan baik, teruji, dan siap beroperasi.',
      }));
    } else if (asset) {
      const todayStr = new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const generatedRef = `MUT/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${asset.id}`;
      setBastData((prev) => ({
        ...prev,
        refNo: generatedRef,
        dateStr: todayStr,
        penerimaInstansi: asset.site?.partner_name || asset.site?.site_name || 'Mitra Site',
        penerimaNama: 'Nama PIC',
        notes: asset.notes || 'Pengujian dengan mencoba di site lain yang menggunakan bandwith lebih kecil',
      }));
    }
  }, [transfer, asset, isOpen]);

  if (!isOpen) return null;

  const handlePrint = () => {
    const snRows = itemsList.map((item, idx) => {
      const snBadges = item.snList && item.snList.length > 0
        ? item.snList.map(sn => `<span style="font-family:monospace;font-size:8.5px;font-weight:700;background:#f1f5f9;color:#0f172a;padding:2px 6px;border-radius:4px;border:1px solid #cbd5e1;display:inline-block;margin:1px;">${sn}</span>`).join('')
        : '<span style="font-size:9px;color:#94a3b8;font-style:italic;">S/N: Tidak Tersedia</span>';
      return `
        <tr style="border-bottom:1px solid #E4E5DC;">
          <td style="padding:7px 8px;border-right:1px solid #E4E5DC;text-align:center;font-weight:700;color:#475569;">${idx + 1}</td>
          <td style="padding:7px 8px;border-right:1px solid #E4E5DC;">
            <div style="font-weight:700;font-size:11px;color:#0f172a;">${item.deviceDisplayName}</div>
            <div style="font-size:9px;color:#718078;margin-top:1px;">Posisi/Rak: ${item.locationDetail || 'Sub Rack'}</div>
            <div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:3px;align-items:center;">
              <span style="font-size:8px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.5px;">S/N:</span>
              ${snBadges}
            </div>
          </td>
          <td style="padding:7px 8px;border-right:1px solid #E4E5DC;font-size:10px;font-weight:600;color:#475569;">${item.categoryName}</td>
          <td style="padding:7px 8px;border-right:1px solid #E4E5DC;font-size:9.5px;line-height:1.5;">
            <div style="color:#718078;"><strong style="color:#475569;">Dari:</strong> ${fromSiteName}</div>
            <div style="color:#0f172a;margin-top:2px;"><strong style="color:#0e7490;">Ke:</strong> ${toSiteName}</div>
          </td>
          <td style="padding:7px 8px;text-align:center;font-weight:700;font-size:11px;color:#0f172a;">${item.unitCount} Unit</td>
        </tr>`;
    }).join('');

    const logoSection = customLogoUrl
      ? `<img src="${customLogoUrl}" alt="Kop Surat" style="width:100%;max-height:90px;object-fit:contain;" />`
      : `
        <div style="background:#182b58;color:white;padding:16px 28px;display:flex;align-items:center;justify-content:space-between;position:relative;overflow:hidden;border-bottom:3px solid #1e3a78;">
          <svg style="position:absolute;right:0;top:0;bottom:0;height:100%;width:180px;pointer-events:none;opacity:0.9;" viewBox="0 0 160 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M110 100 L140 25 L128 25 L148 5 L168 25 L156 25 L126 100 Z" fill="#ffffff"/>
            <path d="M135 100 L158 45 L148 45 L160 20 L172 45 L162 45 L145 100 Z" fill="#ffffff" opacity="0.6"/>
          </svg>
          <div style="z-index:1;">
            <div style="font-size:9px;font-weight:700;letter-spacing:2px;color:#cbd5e1;text-transform:uppercase;">${bastData.companyName}</div>
            <div style="font-size:22px;font-weight:900;letter-spacing:-0.5px;color:white;">${bastData.brandName || 'SAMBA ASSET'}</div>
          </div>
          <div style="text-align:right;z-index:1;padding-right:56px;">
            <div style="font-size:9px;font-weight:700;color:#cbd5e1;text-transform:uppercase;letter-spacing:1px;">${bastData.companyName}</div>
            <div style="font-size:18px;font-weight:900;color:white;letter-spacing:0.5px;">${bastData.brandName}</div>
            <div style="font-size:8px;color:#cbd5e1;margin-top:3px;">✉ ${bastData.companyEmail} &nbsp;|&nbsp; 📞 ${bastData.companyPhone} &nbsp;|&nbsp; 📱 ${bastData.companyWA}</div>
            <div style="font-size:8px;color:#cbd5e1;">📸 ${bastData.companyInstagram} &nbsp;|&nbsp; 🌐 ${bastData.companyWebsite}</div>
          </div>
        </div>`;

    const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>BAST - ${bastData.refNo || 'Dokumen Resmi'}</title>
  <style>
    @page { size: A4 portrait; margin: 8mm 10mm 8mm 10mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: Arial, sans-serif; font-size: 11px; color: #1e293b; background: white; }
    table { width: 100%; border-collapse: collapse; }
    th, td { vertical-align: top; }
    tr { page-break-inside: avoid; }
  </style>
</head>
<body>
  ${logoSection}

  <div style="padding:18px 24px 0 24px;">
    <div style="text-align:center;margin-bottom:12px;">
      <h1 style="font-size:14px;font-weight:900;text-decoration:underline;letter-spacing:2px;text-transform:uppercase;color:#0f172a;">BERITA ACARA SERAH TERIMA (BAST)</h1>
      <p style="font-size:11px;font-family:monospace;color:#475569;margin-top:4px;font-weight:600;">Nomor: ${bastData.refNo}</p>
    </div>

    <p style="font-size:11px;line-height:1.7;color:#334155;margin-bottom:12px;">
      Pada hari ini <strong>${bastData.dateStr}</strong>, kami yang bertanda tangan di bawah ini telah melaksanakan serah terima dan pemindahan aset fisik berupa perangkat telekomunikasi / IT:
    </p>

    <div style="border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;margin-bottom:12px;">
      <table>
        <thead>
          <tr style="background:#f1f5f9;border-bottom:1px solid #cbd5e1;">
            <th style="padding:7px 8px;border-right:1px solid #cbd5e1;width:32px;text-align:center;font-size:9px;text-transform:uppercase;letter-spacing:1px;">NO</th>
            <th style="padding:7px 8px;border-right:1px solid #cbd5e1;font-size:9px;text-transform:uppercase;letter-spacing:1px;">DESKRIPSI PERANGKAT &amp; SERIAL NUMBER</th>
            <th style="padding:7px 8px;border-right:1px solid #cbd5e1;width:90px;font-size:9px;text-transform:uppercase;letter-spacing:1px;">KATEGORI</th>
            <th style="padding:7px 8px;border-right:1px solid #cbd5e1;font-size:9px;text-transform:uppercase;letter-spacing:1px;">LOKASI (ASAL → TUJUAN)</th>
            <th style="padding:7px 8px;text-align:center;width:64px;font-size:9px;text-transform:uppercase;letter-spacing:1px;">JUMLAH</th>
          </tr>
        </thead>
        <tbody>
          ${snRows}
          <tr style="background:#f1f5f9;border-top:2px solid #94a3b8;">
            <td colspan="4" style="padding:7px 8px;text-align:right;border-right:1px solid #cbd5e1;font-weight:700;font-size:9px;text-transform:uppercase;letter-spacing:1px;color:#0f172a;">TOTAL KESELURUHAN PERANGKAT DISERAHTERIMAKAN:</td>
            <td style="padding:7px 8px;text-align:center;font-weight:900;font-size:12px;color:#0f172a;">${totalBASTUnits} Unit</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div style="padding:10px 14px;background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;font-size:10px;margin-bottom:14px;">
      <strong style="color:#0f172a;">Catatan &amp; Syarat Ketentuan:</strong>
      <span style="color:#334155;"> ${bastData.notes || '-'}</span>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px;text-align:center;font-size:10px;padding-bottom:4px;">
      <div>
        <p style="font-weight:800;text-transform:uppercase;letter-spacing:1px;font-size:9px;color:#0f172a;">PIHAK PERTAMA (PEMBERI)</p>
        <p style="font-size:9px;color:#475569;font-weight:600;margin-top:2px;">${bastData.pemberiInstansi}</p>
        <div style="height:52px;border-bottom:1px dashed #94a3b8;margin:8px 12px;"></div>
        <p style="font-weight:700;text-decoration:underline;font-size:11px;color:#0f172a;">${bastData.pemberiNama}</p>
        <p style="font-size:9px;color:#475569;font-weight:600;margin-top:1px;">${bastData.pemberiJabatan}</p>
      </div>
      <div>
        <p style="font-weight:800;text-transform:uppercase;letter-spacing:1px;font-size:9px;color:#0f172a;">PIHAK KEDUA (PENERIMA)</p>
        <p style="font-size:9px;color:#475569;font-weight:600;margin-top:2px;">${bastData.penerimaInstansi}</p>
        <div style="height:52px;border-bottom:1px dashed #94a3b8;margin:8px 12px;"></div>
        <p style="font-weight:700;text-decoration:underline;font-size:11px;color:#0f172a;">${bastData.penerimaNama}</p>
        <p style="font-size:9px;color:#475569;font-weight:600;margin-top:1px;">${bastData.penerimaJabatan}</p>
      </div>
      <div>
        <p style="font-weight:800;text-transform:uppercase;letter-spacing:1px;font-size:9px;color:#0f172a;">MENGETAHUI (OPERASIONAL)</p>
        <p style="font-size:9px;color:#475569;font-weight:600;margin-top:2px;">${bastData.mengetahuiInstansi}</p>
        <div style="height:52px;border-bottom:1px dashed #94a3b8;margin:8px 12px;"></div>
        <p style="font-weight:700;text-decoration:underline;font-size:11px;color:#0f172a;">${bastData.mengetahuiNama}</p>
        <p style="font-size:9px;color:#475569;font-weight:600;margin-top:1px;">${bastData.mengetahuiJabatan}</p>
      </div>
    </div>
  </div>

  <div style="background:#182b58;color:white;padding:10px 24px;display:flex;align-items:center;justify-content:space-between;margin-top:14px;border-top:3px solid #1e3a78;">
    <div style="display:flex;align-items:center;gap:8px;">
      <span style="font-size:16px;font-weight:900;font-style:italic;letter-spacing:-0.5px;">${bastData.brandName || 'SAMBA ASSET'}</span>
    </div>
    <div style="text-align:right;font-size:8px;color:#cbd5e1;line-height:1.6;">
      <div style="font-weight:700;color:white;">${bastData.companyName} - ${bastData.brandName}</div>
      <div>${bastData.companyAddress}</div>
      <div>email: ${bastData.companyEmail} | Phone: ${bastData.companyPhone} | WhatsApp: ${bastData.companyWA}</div>
    </div>
  </div>

  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

    const printWin = window.open('', '_blank', 'width=900,height=700');
    if (printWin) {
      printWin.document.write(htmlContent);
      printWin.document.close();
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCustomLogoUrl(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const targetAsset = transfer ? (transfer.asset || (transfer.items && transfer.items[0]?.asset)) : asset;
  const brandName = targetAsset?.brand || transfer?.asset_brand || '';
  const modelName = targetAsset?.model || transfer?.asset_model || '';
  const deviceDisplayName = (brandName && brandName !== '-' ? brandName + ' ' : '') + (modelName && modelName !== '-' ? modelName : (brandName || 'Perangkat Jaringan'));

  const fromSiteName = transfer
    ? (transfer.from_site
        ? `${transfer.from_site?.site_name || ''} - ${transfer.from_site?.partner_name || ''} (${transfer.from_site?.branch?.name || ''})`
        : (transfer.from_partner_name ? `${transfer.from_partner_name} - ${transfer.from_site_name}` : (transfer.from_site_name || '-')))
    : targetAsset?.site
    ? `${targetAsset.site.site_name || ''} - ${targetAsset.site.partner_name || ''} (${targetAsset.site.branch?.name || ''})`
    : '-';

  const toSiteName = transfer
    ? (transfer.to_site
        ? `${transfer.to_site?.site_name || ''} - ${transfer.to_site?.partner_name || ''} (${transfer.to_site?.branch?.name || ''})`
        : (transfer.to_partner_name ? `${transfer.to_partner_name} - ${transfer.to_site_name}` : (transfer.to_site_name || 'Site Operasional Lapangan')))
    : 'Site Operasional Lapangan';

  const snText = transfer ? transfer.serial_numbers : targetAsset?.serial_number || '';
  const snList = parseSNList(snText);

  // Multi-device items preparation for unified BAST document
  const isBatch = transfer && transfer.items && transfer.items.length > 0;
  const itemsList = isBatch
    ? transfer.items.map((it) => {
        const a = it.asset;
        const b = a?.brand || it.asset_brand || '';
        const m = a?.model || it.asset_model || '';
        const devName = (b && b !== '-' ? b + ' ' : '') + (m && m !== '-' ? m : (b || 'Perangkat Jaringan'));
        const snT = it.serial_numbers || a?.serial_number || '';
        return {
          asset: a,
          brandName: b,
          modelName: m,
          deviceDisplayName: devName,
          categoryName: a?.category?.name || it.category_name || 'Perangkat Jaringan',
          locationDetail: a?.location_detail || 'Sub Rack',
          unitCount: it.unit_count || 1,
          snList: parseSNList(snT),
        };
      })
    : [
        {
          asset: targetAsset,
          brandName,
          modelName,
          deviceDisplayName,
          categoryName: targetAsset?.category?.name || transfer?.category_name || 'Perangkat Jaringan',
          locationDetail: targetAsset?.location_detail || 'Sub Rack',
          unitCount: transfer ? transfer.unit_count : targetAsset?.unit_count || 1,
          snList,
        },
      ];

  const totalBASTUnits = itemsList.reduce((acc, it) => acc + (it.unitCount || 1), 0);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-[#142522]/75 backdrop-blur-sm overflow-y-auto">
      

      <div className="w-full max-w-4xl rounded-2xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 my-auto">
        
        {/* Modal Header Bar */}
        <div className="p-4 bg-[#F8F7F2] dark:bg-[#223B35] border-b border-[#E4E5DC] dark:border-[#355047] flex items-center justify-between no-print">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-[#DDF3EC] dark:bg-[#31584C]/40 text-[#0F766E] dark:text-[#8DD6BB] border border-[#0F766E]/20">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#27332F] dark:text-[#F1F5F2]">Preview & cetak Dokumen Resmi BAST</h3>
              <p className="text-[11px] text-slate-400">Template Vector Kop Surat resmi PT Media Cepat Indonesia - Rapid Network</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setShowEditPanel(!showEditPanel)}
              className="px-3 py-1.5 rounded-xl bg-[#F4F2EB] dark:bg-[#223B35] hover:bg-[#EAE7DC] dark:hover:bg-[#2B4840] text-[#27332F] dark:text-[#B8CCC3] text-xs font-semibold flex items-center space-x-1.5 transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#8DD6BB]" />
              <span>{showEditPanel ? 'Sembunyikan Panel Edit' : 'Edit Penandatangan & Kop'}</span>
              {showEditPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#718078] dark:text-[#829A8F] hover:text-[#27332F] dark:hover:text-[#F1F5F2] hover:bg-[#EAE7DC] dark:hover:bg-[#2B4840] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Collapsible Edit Panel */}
        {showEditPanel && (
          <div className="p-4 bg-[#F8F7F2] dark:bg-[#142522] border-b border-[#E4E5DC] dark:border-[#355047] no-print space-y-4 max-h-[38vh] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[#0F766E] dark:text-[#8DD6BB] uppercase tracking-wider">Kustomisasi Penandatangan & Kop Surat</h4>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetBastKop}
                  className="px-2.5 py-1 bg-white dark:bg-[#223B35] hover:bg-[#EAE7DC] text-[11px] font-semibold text-[#718078] dark:text-[#B8CCC3] rounded-lg border border-[#E4E5DC] dark:border-[#355047] flex items-center space-x-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Default</span>
                </button>
                <label className="cursor-pointer px-3 py-1 bg-[#F4F2EB] dark:bg-[#223B35] hover:bg-[#EAE7DC] dark:hover:bg-[#2B4840] text-xs text-[#27332F] dark:text-[#F1F5F2] rounded-lg border border-[#E4E5DC] dark:border-[#355047] flex items-center space-x-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-teal-400" />
                  <span>{customLogoUrl ? 'Ganti Image Kop' : 'Upload Image Kop (Optional)'}</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] font-bold text-[#718078] dark:text-[#829A8F] block mb-1">Nama Brand / Tulisan Besar Kop (Bisa Kustom):</label>
                <input
                  type="text"
                  placeholder="Contoh: Nama Brand / Perusahaan Anda"
                  value={bastData.brandName}
                  onChange={(e) => updateBastFields({ brandName: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2.5 py-1.5 font-bold text-[#27332F] dark:text-[#F1F5F2]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[#718078] dark:text-[#829A8F] block mb-1">Nama PT / Sub-Judul Perusahaan:</label>
                <input
                  type="text"
                  placeholder="Opsional"
                  value={bastData.companyName}
                  onChange={(e) => updateBastFields({ companyName: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2.5 py-1.5 text-[#27332F] dark:text-[#F1F5F2]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {/* Pemberi */}
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] space-y-2">
                <span className="font-bold text-[#27332F] dark:text-[#B8CCC3] block">Pihak Pertama (Pemberi):</span>
                <input
                  type="text"
                  placeholder="Nama Pemberi"
                  value={bastData.pemberiNama}
                  onChange={(e) => setBastData({ ...bastData, pemberiNama: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-[#27332F] dark:text-[#F1F5F2]"
                />
                <input
                  type="text"
                  placeholder="Jabatan Pemberi"
                  value={bastData.pemberiJabatan}
                  onChange={(e) => setBastData({ ...bastData, pemberiJabatan: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-[#27332F] dark:text-[#F1F5F2]"
                />
              </div>

              {/* Penerima */}
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] space-y-2">
                <span className="font-bold text-[#27332F] dark:text-[#B8CCC3] block">Pihak Kedua (Penerima):</span>
                <input
                  type="text"
                  placeholder="Nama Penerima"
                  value={bastData.penerimaNama}
                  onChange={(e) => setBastData({ ...bastData, penerimaNama: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-[#27332F] dark:text-[#F1F5F2]"
                />
                <input
                  type="text"
                  placeholder="Jabatan Penerima"
                  value={bastData.penerimaJabatan}
                  onChange={(e) => setBastData({ ...bastData, penerimaJabatan: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-[#27332F] dark:text-[#F1F5F2]"
                />
              </div>

              {/* Mengetahui */}
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] space-y-2">
                <span className="font-bold text-[#27332F] dark:text-[#B8CCC3] block">Mengetahui (Operasional):</span>
                <input
                  type="text"
                  placeholder="Nama Head"
                  value={bastData.mengetahuiNama}
                  onChange={(e) => setBastData({ ...bastData, mengetahuiNama: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-[#27332F] dark:text-[#F1F5F2]"
                />
                <input
                  type="text"
                  placeholder="Jabatan Head"
                  value={bastData.mengetahuiJabatan}
                  onChange={(e) => setBastData({ ...bastData, mengetahuiJabatan: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-[#27332F] dark:text-[#F1F5F2]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[#718078] dark:text-[#829A8F] block mb-1">Nomor BAST:</label>
                <input
                  type="text"
                  value={bastData.refNo}
                  onChange={(e) => setBastData({ ...bastData, refNo: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-[#27332F] dark:text-[#F1F5F2]"
                />
              </div>
              <div>
                <label className="text-[#718078] dark:text-[#829A8F] block mb-1">Catatan & Syarat Ketentuan:</label>
                <input
                  type="text"
                  value={bastData.notes}
                  onChange={(e) => setBastData({ ...bastData, notes: e.target.value })}
                  className="w-full bg-[#F8F7F2] dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded px-2 py-1 text-[#27332F] dark:text-[#F1F5F2]"
                />
              </div>
            </div>
          </div>
        )}

        {/* Printable Document Body (High Quality Vector HTML/CSS Layout - Fleksibel Standar A4) */}
        <div className="p-0 bg-white text-slate-900 max-h-[75vh] overflow-y-auto font-sans shadow-inner" id="printable-bast">
          
          <div className="flex flex-col justify-between bg-white w-full">
            
            {/* TOP CONTAINER: HEADER KOP SURAT */}
            <div>
              {customLogoUrl ? (
                <div className="w-full">
                  <img src={customLogoUrl} alt="Custom Kop Surat Logo" className="w-full max-h-[140px] print:max-h-[90px] object-contain" />
                </div>
              ) : (
                /* OFFICIAL VECTOR HTML/CSS KOP SURAT BANNER */
                <div className="bg-[#182b58] text-white px-8 py-5 print:px-6 print:py-3.5 relative overflow-hidden flex items-center justify-between border-b-4 print:border-b-2 border-[#1e3a78] print:bg-[#182b58] print:text-white print-avoid-break">
                  
                  {/* Decorative Background Arrow Graphic */}
                  <div className="absolute right-0 top-0 bottom-0 w-56 pointer-events-none opacity-95">
                    <svg viewBox="0 0 160 100" fill="none" className="w-full h-full">
                      <path d="M110 100 L140 25 L128 25 L148 5 L168 25 L156 25 L126 100 Z" fill="#ffffff" />
                      <path d="M135 100 L158 45 L148 45 L160 20 L172 45 L162 45 L145 100 Z" fill="#ffffff" opacity="0.65" />
                    </svg>
                  </div>

                  {/* Left Brand Identity */}
                  <div className="z-10 flex items-center space-x-3">
                    <div className="text-left">
                      <div className="text-[11px] print:text-[10px] font-bold tracking-widest text-slate-200 uppercase">
                        {bastData.companyName}
                      </div>
                      <div className="text-2xl print:text-xl font-black tracking-tight text-white flex items-center space-x-1">
                        <span>{bastData.brandName || 'SAMBA ASSET'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Company Details */}
                  <div className="text-right z-10 pr-20 print:pr-12 text-[10px] print:text-[8.5px] leading-tight space-y-0.5 text-slate-200">
                    <div className="font-bold text-slate-200 uppercase tracking-wide text-[10.5px] print:text-[9px]">
                      {bastData.companyName}
                    </div>
                    <div className="text-xl print:text-base font-black text-white tracking-wide">
                      {bastData.brandName}
                    </div>
                    <div className="flex items-center justify-end space-x-2 text-[9.5px] print:text-[8px] text-slate-200 pt-0.5 font-medium">
                      <span>✉ {bastData.companyEmail}</span>
                      <span>📞 {bastData.companyPhone}</span>
                      <span>📱 {bastData.companyWA}</span>
                    </div>
                    <div className="flex items-center justify-end space-x-2 text-[9.5px] print:text-[8px] text-slate-200 font-medium">
                      <span>📸 {bastData.companyInstagram}</span>
                      <span>🌐 {bastData.companyWebsite}</span>
                    </div>
                  </div>

                </div>
              )}

              {/* DOCUMENT MAIN CONTENT */}
              <div className="px-8 py-5 print:px-6 print:py-3.5 space-y-4 print:space-y-3 text-slate-800 text-xs print:text-[11px]">
                
                {/* JUDUL DOKUMEN BAST */}
                <div className="text-center my-2 print:my-1.5 print-avoid-break">
                  <h1 className="text-base print:text-[14px] font-extrabold underline tracking-wider text-slate-900 uppercase">
                    BERITA ACARA SERAH TERIMA (BAST)
                  </h1>
                  <p className="text-xs print:text-[11px] font-mono text-slate-700 mt-1 print:mt-0.5 font-semibold">
                    Nomor: {bastData.refNo}
                  </p>
                </div>

                {/* TEKS PEMBUKA */}
                <p className="text-xs print:text-[11px] leading-relaxed text-slate-800 print-avoid-break">
                  Pada hari ini <strong>{bastData.dateStr}</strong>, kami yang bertanda tangan di bawah ini telah melaksanakan serah terima dan pemindahan aset fisik berupa perangkat telekomunikasi / IT:
                </p>

                {/* TABEL SPESIFIKASI PERANGKAT & SERIAL NUMBER TERPADU */}
                <div className="overflow-hidden border border-slate-300 rounded-xl print:rounded-lg shadow-sm">
                  <table className="w-full text-xs print:text-[10px] text-left border-collapse">
                    <thead className="bg-slate-100/95 border-b border-slate-300 text-slate-800 font-bold uppercase tracking-wider text-[11px] print:text-[9.5px]">
                      <tr>
                        <th className="p-2 border-r border-slate-300 w-8 text-center">NO</th>
                        <th className="p-2 border-r border-slate-300">DESKRIPSI PERANGKAT & SERIAL NUMBER</th>
                        <th className="p-2 border-r border-slate-300 w-28">KATEGORI</th>
                        <th className="p-2 border-r border-slate-300">LOKASI (ASAL → TUJUAN)</th>
                        <th className="p-2 text-center w-20">JUMLAH</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-800">
                      {itemsList.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2 border-r border-slate-200 text-center font-bold text-slate-700">
                            {idx + 1}
                          </td>
                          <td className="p-2 border-r border-slate-200">
                            <div className="font-bold text-slate-900 text-xs print:text-[10.5px]">
                              {item.deviceDisplayName}
                            </div>
                            <div className="text-[10px] print:text-[8.5px] text-[#718078] dark:text-[#829A8F] font-medium">
                              Posisi/Rak: {item.locationDetail || 'Sub Rack'}
                            </div>
                            {/* Serial Number terpadu langsung di bawah perangkat */}
                            {item.snList && item.snList.length > 0 ? (
                              <div className="mt-1 flex flex-wrap gap-1 items-center">
                                <span className="text-[9px] font-bold text-slate-600 uppercase tracking-wider">S/N:</span>
                                {item.snList.map((sn, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className="font-mono text-[9px] font-bold bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded border border-slate-300 leading-none shadow-2xs"
                                  >
                                    {sn}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <div className="mt-0.5 text-[9px] text-[#718078] dark:text-[#829A8F] italic">S/N: Tidak Tersedia</div>
                            )}
                          </td>
                          <td className="p-2 border-r border-slate-200 font-medium text-slate-700">
                            {item.categoryName}
                          </td>
                          <td className="p-2 border-r border-slate-200 text-[10.5px] print:text-[9px] leading-tight">
                            <div className="text-slate-600"><strong className="text-slate-700">Dari:</strong> {fromSiteName}</div>
                            <div className="text-slate-900 mt-0.5"><strong className="text-cyan-800">Ke:</strong> {toSiteName}</div>
                          </td>
                          <td className="p-2 text-center font-bold text-slate-900 text-sm print:text-xs">
                            {item.unitCount} Unit
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-100/90 font-bold text-slate-900 border-t-2 border-slate-300">
                        <td colSpan="4" className="p-2 text-right border-r border-slate-300 uppercase text-[10px] print:text-[9px] tracking-wider">
                          TOTAL KESELURUHAN PERANGKAT DISERAHTERIMAKAN:
                        </td>
                        <td className="p-2 text-center text-sm print:text-xs font-black text-slate-900">
                          {totalBASTUnits} Unit
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* BOX CATATAN & SYARAT KETENTUAN */}
                <div className="p-3 print:p-2 bg-amber-50/50 border border-amber-300/80 rounded-xl print:rounded-lg text-xs print:text-[10px]">
                  <span className="font-bold text-slate-900 mr-1.5">Catatan & Syarat Ketentuan:</span>
                  <span className="text-slate-700">
                    {bastData.notes || 'Pengujian dengan mencoba di site lain yang menggunakan bandwith lebih kecil'}
                  </span>
                </div>

                {/* 3 KOLOM TANDA TANGAN RESMI */}
                <div className="pt-3 mt-2 grid grid-cols-3 gap-6 print:gap-4 text-center text-xs print:text-[10px]">
                  
                  {/* Pihak 1: Pemberi */}
                  <div className="flex flex-col justify-between h-32 print:h-26">
                    <div>
                      <p className="font-extrabold text-slate-900 uppercase tracking-wide print:text-[9.5px]">PIHAK PERTAMA (PEMBERI)</p>
                      <p className="text-[10.5px] print:text-[8.5px] text-slate-600 font-medium mt-0.5">{bastData.pemberiInstansi}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-900 underline text-sm print:text-xs tracking-wide">{bastData.pemberiNama}</p>
                      <p className="text-[10.5px] print:text-[8.5px] text-slate-600 font-medium">{bastData.pemberiJabatan}</p>
                    </div>
                  </div>

                  {/* Pihak 2: Penerima */}
                  <div className="flex flex-col justify-between h-32 print:h-26">
                    <div>
                      <p className="font-extrabold text-slate-900 uppercase tracking-wide print:text-[9.5px]">PIHAK KEDUA (PENERIMA)</p>
                      <p className="text-[10.5px] print:text-[8.5px] text-slate-600 font-medium mt-0.5">{bastData.penerimaInstansi}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-900 underline text-sm print:text-xs tracking-wide">{bastData.penerimaNama}</p>
                      <p className="text-[10.5px] print:text-[8.5px] text-slate-600 font-medium">{bastData.penerimaJabatan}</p>
                    </div>
                  </div>

                  {/* Pihak 3: Mengetahui */}
                  <div className="flex flex-col justify-between h-32 print:h-26">
                    <div>
                      <p className="font-extrabold text-slate-900 uppercase tracking-wide print:text-[9.5px]">MENGETAHUI (OPERASIONAL)</p>
                      <p className="text-[10.5px] print:text-[8.5px] text-slate-600 font-medium mt-0.5">{bastData.mengetahuiInstansi}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-900 underline text-sm print:text-xs tracking-wide">{bastData.mengetahuiNama}</p>
                      <p className="text-[10.5px] print:text-[8.5px] text-slate-600 font-medium">{bastData.mengetahuiJabatan}</p>
                    </div>
                  </div>

                </div>

              </div>
            </div>

            {/* BOTTOM CONTAINER: FOOTER KOP SURAT (VECTOR HTML/CSS) */}
            <div className="bg-[#182b58] text-white px-8 py-3 print:px-6 print:py-2 flex items-center justify-between border-t-4 print:border-t-2 border-[#1e3a78] mt-4 print:mt-3 print:bg-[#182b58] print:text-white">
              <div className="flex items-center space-x-2">
                <span className="text-xl print:text-base font-black italic tracking-tighter text-white">{bastData.brandName || 'SAMBA ASSET'}</span>
              </div>
              <div className="text-right text-[9.5px] print:text-[8px] text-slate-200 leading-tight">
                <div className="font-bold text-white">{bastData.companyName} - {bastData.brandName}</div>
                <div className="text-slate-300">{bastData.companyAddress}</div>
                <div className="text-slate-300">
                  email: {bastData.companyEmail} | Phone: {bastData.companyPhone} | WhatsApp: {bastData.companyWA}
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 bg-[#F8F7F2] dark:bg-[#223B35] border-t border-[#E4E5DC] dark:border-[#355047] flex items-center justify-between no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#F4F2EB] dark:bg-[#223B35] hover:bg-[#EAE7DC] dark:hover:bg-[#2B4840] text-[#27332F] dark:text-[#B8CCC3] text-xs font-medium transition-colors"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#16845B] text-white font-bold text-xs flex items-center space-x-2 shadow-lg shadow-[#0F766E]/20 active:scale-95 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Dokumen BAST (Print / PDF)</span>
          </button>
        </div>

      </div>
    </div>
  );
};

export default BASTModal;
