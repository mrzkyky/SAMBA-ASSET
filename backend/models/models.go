package models

import (
	"time"
)

type User struct {
	ID              uint       `gorm:"primaryKey" json:"id"`
	Username        string     `gorm:"size:50;uniqueIndex;not null" json:"username"`
	Email           string     `gorm:"size:100;uniqueIndex;not null" json:"email"`
	PasswordHash    string     `gorm:"size:255;not null" json:"-"`
	Role            string     `gorm:"size:20;default:'Auditor';index" json:"role"` // 'Super Admin', 'Branch Admin', 'Auditor'
	BranchID        *uint      `gorm:"index" json:"branch_id"`                      // Nullable for Super Admin
	Branch          *Branch    `gorm:"foreignKey:BranchID" json:"branch,omitempty"`
	Avatar          string     `gorm:"type:text" json:"avatar"`
	IsVerified      bool       `gorm:"default:false" json:"is_verified"`
	VerificationOTP string     `gorm:"size:10" json:"-"`
	OTPExpiresAt    *time.Time `json:"-"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`
}

type LoginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type RegisterRequest struct {
	Username string `json:"username" binding:"required"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
	BranchID *uint  `json:"branch_id"`
}

type VerifyEmailRequest struct {
	Email string `json:"email" binding:"required"`
	OTP   string `json:"otp" binding:"required"`
}

type ResendOTPRequest struct {
	Email string `json:"email" binding:"required"`
}

type LoginResponse struct {
	Token string  `json:"token"`
	User  UserDTO `json:"user"`
}

type UserDTO struct {
	ID         uint      `json:"id"`
	Username   string    `json:"username"`
	Email      string    `json:"email"`
	Role       string    `json:"role"`
	BranchID   *uint     `json:"branch_id"`
	Branch     *Branch   `json:"branch,omitempty"`
	Avatar     string    `json:"avatar"`
	IsVerified bool      `json:"is_verified"`
	CreatedAt  time.Time `json:"created_at"`
}

type UserDirectoryDTO struct {
	ID         uint      `json:"id"`
	Username   string    `json:"username"`
	Email      string    `json:"email,omitempty"`
	Role       string    `json:"role"`
	BranchID   *uint     `json:"branch_id"`
	Branch     *Branch   `json:"branch,omitempty"`
	Avatar     string    `json:"avatar"`
	IsVerified bool      `json:"is_verified"`
	CreatedAt  time.Time `json:"created_at"`
}

type UpdateMyProfileRequest struct {
	Username     string `json:"username"`
	Avatar       string `json:"avatar"`
	RemoveAvatar bool   `json:"remove_avatar"`
}

type RequestPasswordResetRequest struct {
	Identifier string `json:"identifier"`
	Email      string `json:"email"`
}

type ConfirmPasswordResetRequest struct {
	Email       string `json:"email"`
	Identifier  string `json:"identifier"`
	OTP         string `json:"otp" binding:"required"`
	NewPassword string `json:"new_password" binding:"required,min=6"`
}

type CreateUserRequest struct {
	Username string `json:"username" binding:"required"`
	Email    string `json:"email" binding:"required"`
	Password string `json:"password" binding:"required"`
	Role     string `json:"role" binding:"required"`
	BranchID *uint  `json:"branch_id"`
}

type UpdateUserRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	Role     string `json:"role"`
	BranchID *uint  `json:"branch_id"`
}

type Branch struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Code      string    `gorm:"size:50;uniqueIndex;not null" json:"code"`
	Name      string    `gorm:"size:100;not null" json:"name"`
	Province  string    `gorm:"size:100;not null" json:"province"`
	Sites     []Site    `gorm:"foreignKey:BranchID;constraint:OnDelete:CASCADE" json:"sites,omitempty"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Site struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	BranchID    uint      `gorm:"not null;index" json:"branch_id"`
	Branch      *Branch   `gorm:"foreignKey:BranchID" json:"branch,omitempty"`
	PartnerName string    `gorm:"size:100;not null" json:"partner_name"`
	SiteName    string    `gorm:"size:100;not null" json:"site_name"`
	Address     string    `gorm:"type:text" json:"address"`
	Assets      []Asset   `gorm:"foreignKey:SiteID;constraint:OnDelete:CASCADE" json:"assets,omitempty"`
	Projects    []Project `gorm:"foreignKey:SiteID;constraint:OnDelete:CASCADE" json:"projects,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// Project represents an implementation/deployment/maintenance project that can span zero, one, or multiple Sites and Assets
type Project struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	SiteID       *uint     `gorm:"index" json:"site_id"`
	Site         *Site     `gorm:"foreignKey:SiteID" json:"site,omitempty"`
	BranchID     *uint     `gorm:"index" json:"branch_id"`
	Branch       *Branch   `gorm:"foreignKey:BranchID" json:"branch,omitempty"`
	Sites        []Site    `gorm:"many2many:project_sites;" json:"sites,omitempty"`
	Assets       []Asset   `gorm:"foreignKey:ProjectID" json:"assets,omitempty"`
	ProjectCode  string    `gorm:"size:60;index" json:"project_code"`
	Name         string    `gorm:"size:200;not null" json:"name"`
	ProjectGroup string    `gorm:"size:120;default:'Umum';index" json:"project_group"` // Grouping label e.g. 'Instalasi Baru', 'Upgrade & Migrasi', 'Maintenance', 'Corporate Rollout'
	Status       string    `gorm:"size:50;default:'Selesai';index" json:"status"`      // 'Perencanaan', 'Dikerjakan', 'Selesai', 'Ditunda'
	StartDate    string    `gorm:"size:30" json:"start_date"`
	EndDate      string    `gorm:"size:30" json:"end_date"`
	PICName      string    `gorm:"size:100" json:"pic_name"`
	Description  string    `gorm:"type:text" json:"description"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Category struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `gorm:"size:100;uniqueIndex;not null" json:"name"`
	Assets    []Asset   `gorm:"foreignKey:CategoryID" json:"assets,omitempty"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Segment struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	Name        string    `gorm:"size:100;uniqueIndex;not null" json:"name"`
	Description string    `gorm:"size:255" json:"description"`
	Color       string    `gorm:"size:20;default:'#06b6d4'" json:"color"` // Hex color for badge
	Assets      []Asset   `gorm:"foreignKey:SegmentID" json:"assets,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Asset struct {
	ID             uint      `gorm:"primaryKey" json:"id"`
	SiteID         uint      `gorm:"not null;index" json:"site_id"`
	Site           *Site     `gorm:"foreignKey:SiteID" json:"site,omitempty"`
	CategoryID     uint      `gorm:"not null;index" json:"category_id"`
	Category       *Category `gorm:"foreignKey:CategoryID" json:"category,omitempty"`
	SegmentID      *uint     `gorm:"index" json:"segment_id"`
	Segment        *Segment  `gorm:"foreignKey:SegmentID" json:"segment,omitempty"`
	ProjectID      *uint     `gorm:"index" json:"project_id"`
	Project        *Project  `gorm:"foreignKey:ProjectID" json:"project,omitempty"`
	Building       string    `gorm:"size:150;default:'';index" json:"building"` // Gedung / Plot / Area (sub-site grouping, e.g. 'Gedung Pembibitan', 'Booth Kantin Depan')
	AssetType      string    `gorm:"size:50;default:'Aktif';index" json:"asset_type"` // 'Aktif', 'Pasif', 'Interconnect', 'Power'
	Brand          string    `gorm:"size:255;not null" json:"brand"`
	Model          string    `gorm:"size:255;not null" json:"model"`
	SerialNumber   string    `gorm:"type:text;not null" json:"serial_number"`
	LocationDetail string    `gorm:"type:text;default:'Main Rack'" json:"location_detail"`
	UnitCount      int       `gorm:"default:1;not null" json:"unit_count"`
	Status         string    `gorm:"size:50;default:'Aktif';index" json:"status"`       // 'Aktif', 'Nonaktif', 'Maintenance', 'Rusak', 'Retired', 'Hilang'
	Condition      string    `gorm:"size:50;default:'Baik';index" json:"condition"`     // 'Baik', 'Perlu Perbaikan', 'Rusak'
	Ownership      string    `gorm:"size:50;default:'Aset Tetap';index" json:"ownership"` // 'Aset Tetap', 'Aset Hibah', 'Aset Kontrak'
	Notes          string    `gorm:"type:text" json:"notes"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type AssetTransfer struct {
	ID                 uint      `gorm:"primaryKey" json:"id"`
	ReferenceNo        string    `gorm:"size:50;index;not null" json:"reference_no"`
	AssetID            *uint     `gorm:"index" json:"asset_id"`
	Asset              *Asset    `gorm:"foreignKey:AssetID" json:"asset,omitempty"`
	FromSiteID         *uint     `gorm:"index" json:"from_site_id"`
	FromSite           *Site     `gorm:"foreignKey:FromSiteID" json:"from_site,omitempty"`
	ToSiteID           *uint     `gorm:"index" json:"to_site_id"`
	ToSite             *Site     `gorm:"foreignKey:ToSiteID" json:"to_site,omitempty"`
	UnitCount          int       `gorm:"default:1;not null" json:"unit_count"`
	SerialNumbers      string    `gorm:"type:text" json:"serial_numbers"`
	TransferDate       time.Time `json:"transfer_date"`
	Reason             string    `gorm:"type:text" json:"reason"`
	PerformedByUserID *uint     `gorm:"index" json:"performed_by_user_id"`
	PerformedByUser   *User     `gorm:"foreignKey:PerformedByUserID" json:"performed_by_user,omitempty"`
	// Historical snapshot fields to preserve BAST audit records if sites or assets are removed
	AssetBrand         string    `gorm:"size:255" json:"asset_brand"`
	AssetModel         string    `gorm:"size:255" json:"asset_model"`
	CategoryName       string    `gorm:"size:100" json:"category_name"`
	FromSiteName       string    `gorm:"size:255" json:"from_site_name"`
	FromPartnerName    string    `gorm:"size:255" json:"from_partner_name"`
	FromBranchName     string    `gorm:"size:100" json:"from_branch_name"`
	ToSiteName         string    `gorm:"size:255" json:"to_site_name"`
	ToPartnerName      string    `gorm:"size:255" json:"to_partner_name"`
	ToBranchName       string    `gorm:"size:100" json:"to_branch_name"`
	CreatedAt          time.Time `json:"created_at"`
}

type CreateTransferRequest struct {
	AssetID       uint   `json:"asset_id" binding:"required"`
	ToSiteID      uint   `json:"to_site_id" binding:"required"`
	UnitCount     int    `json:"unit_count" binding:"required"`
	SerialNumbers string `json:"serial_numbers"`
	Reason        string `json:"reason"`
	ReferenceNo   string `json:"reference_no"`
}

type BatchTransferItem struct {
	AssetID       uint   `json:"asset_id" binding:"required"`
	UnitCount     int    `json:"unit_count" binding:"required"`
	SerialNumbers string `json:"serial_numbers"`
}

type CreateBatchTransferRequest struct {
	ToSiteID    uint                `json:"to_site_id" binding:"required"`
	Reason      string              `json:"reason"`
	ReferenceNo string              `json:"reference_no"`
	Items       []BatchTransferItem `json:"items" binding:"required"`
}

type AuditLog struct {
	ID           uint              `gorm:"primaryKey" json:"id"`
	UserID       *uint             `gorm:"index" json:"user_id"`
	User         *User             `gorm:"foreignKey:UserID" json:"user,omitempty"`
	ActorProfile *UserDirectoryDTO `gorm:"-" json:"actor_profile,omitempty"`
	Username     string            `gorm:"size:50;not null" json:"username"`
	Action       string            `gorm:"size:50;not null" json:"action"`
	Details      string            `gorm:"type:text" json:"details"`
	IPAddress    string            `gorm:"size:50" json:"ip_address"`
	CreatedAt    time.Time         `json:"created_at"`
}

type StatsResponse struct {
	TotalBranches     int64 `json:"total_branches"`
	TotalSites        int64 `json:"total_sites"`
	TotalCategories   int64 `json:"total_categories"`
	TotalAssets       int64 `json:"total_assets"`
	TotalUnits        int64 `json:"total_units"`
	ActiveAssets      int64 `json:"active_assets"`
	InactiveAssets    int64 `json:"inactive_assets"`
	PassiveAssets     int64 `json:"passive_assets"`
	MaintenanceAssets int64 `json:"maintenance_assets"`
	DamagedAssets     int64 `json:"damaged_assets"`
	BackupAssets      int64 `json:"backup_assets"`
	FixedAssets       int64 `json:"fixed_assets"`
	GrantAssets       int64 `json:"grant_assets"`
	ContractAssets    int64 `json:"contract_assets"`
	MissingSNAssets   int64 `json:"missing_sn_assets"`
	MissingSNSites    int64 `json:"missing_sn_sites"`
	TotalProjects     int64 `json:"total_projects"`
	CompletedProjects int64 `json:"completed_projects"`
	OngoingProjects   int64 `json:"ongoing_projects"`
	PlannedProjects   int64 `json:"planned_projects"`
}

type MissingSNSiteDTO struct {
	Site         Site    `json:"site"`
	Branch       Branch  `json:"branch"`
	Assets       []Asset `json:"assets"`
	MissingCount int     `json:"missing_count"`
}

type CategoryGroupDTO struct {
	Category Category `json:"category"`
	Assets   []Asset  `json:"assets"`
}

type SiteGroupDTO struct {
	Site           Site               `json:"site"`
	CategoryGroups []CategoryGroupDTO `json:"category_groups"`
}

type BranchHierarchyDTO struct {
	Branch     Branch         `json:"branch"`
	SiteGroups []SiteGroupDTO `json:"site_groups"`
}

// OfficeUnit represents an internal company office/branch location (Pusat, Cabang Utama, Sub-Branch/Unit Kantor)
type OfficeUnit struct {
	ID           uint          `gorm:"primaryKey" json:"id"`
	BranchID     *uint         `gorm:"index" json:"branch_id"` // Nullable: null for Pusat / Head Office
	Branch       *Branch       `gorm:"foreignKey:BranchID" json:"branch,omitempty"`
	ParentUnitID *uint         `gorm:"index" json:"parent_unit_id"` // For hierarchical sub-units
	UnitName     string        `gorm:"size:150;not null" json:"unit_name"` // e.g. "Kantor Cabang Brebes", "Kantor Unit Jatibarang"
	UnitType     string        `gorm:"size:50;default:'Cabang Utama';index" json:"unit_type"` // 'Pusat', 'Cabang Utama', 'Kantor Unit / Sub-Branch', 'Gudang Cabang'
	Code         string        `gorm:"size:50;index" json:"code"` // e.g. "HO-PST", "KTR-BRB", "UNT-JTB"
	Address      string        `gorm:"type:text" json:"address"`
	PICName      string        `gorm:"size:100" json:"pic_name"`
	PICPhone     string        `gorm:"size:50" json:"pic_phone"`
	Assets       []OfficeAsset `gorm:"foreignKey:OfficeUnitID;constraint:OnDelete:CASCADE" json:"assets,omitempty"`
	CreatedAt    time.Time     `json:"created_at"`
	UpdatedAt    time.Time     `json:"updated_at"`
}

// OfficeAsset represents internal company equipment (servers, routers, switches, UPS, PCs, racks)
type OfficeAsset struct {
	ID             uint        `gorm:"primaryKey" json:"id"`
	OfficeUnitID   uint        `gorm:"not null;index" json:"office_unit_id"`
	OfficeUnit     *OfficeUnit `gorm:"foreignKey:OfficeUnitID" json:"office_unit,omitempty"`
	AssetType      string      `gorm:"size:50;default:'Aktif';index" json:"asset_type"` // 'Aktif', 'Pasif', 'Server & Komputasi', 'Jaringan Kantor', 'Power & UPS', 'Workstation/PC'
	Brand          string      `gorm:"size:255;not null" json:"brand"`
	Model          string      `gorm:"size:255;not null" json:"model"`
	SerialNumber   string      `gorm:"type:text;not null" json:"serial_number"`
	LocationDetail string      `gorm:"size:150;default:'Ruang Server'" json:"location_detail"` // e.g. "Ruang Server - Rack A", "NOC", "Front Office"
	UnitCount      int         `gorm:"default:1;not null" json:"unit_count"`
	IPAddress      string      `gorm:"size:100" json:"ip_address"` // e.g. "192.168.10.2 / VLAN 10" (Opsional/Catatan)
	MACAddress     string      `gorm:"size:50" json:"mac_address"`  // Opsional
	Status         string      `gorm:"size:50;default:'Aktif';index" json:"status"` // 'Aktif', 'Nonaktif', 'Maintenance', 'Rusak', 'Spare'
	Condition      string      `gorm:"size:50;default:'Baik';index" json:"condition"` // 'Baik', 'Perlu Perbaikan', 'Rusak'
	Ownership      string      `gorm:"size:50;default:'Aset Perusahaan'" json:"ownership"`
	Notes          string      `gorm:"type:text" json:"notes"`
	CreatedAt      time.Time   `json:"created_at"`
	UpdatedAt      time.Time   `json:"updated_at"`
}

// OfficeStatsDTO provides separated statistics for internal office assets
type OfficeStatsDTO struct {
	TotalOfficeAssets int64 `json:"total_office_assets"`
	TotalOfficeUnits  int64 `json:"total_office_units"`
	ServerAssets      int64 `json:"server_assets"`
	NetworkAssets     int64 `json:"network_assets"`
	ActiveAssets      int64 `json:"active_assets"`
	MaintenanceAssets int64 `json:"maintenance_assets"`
	DamagedAssets     int64 `json:"damaged_assets"`
	SpareAssets       int64 `json:"spare_assets"`
}
