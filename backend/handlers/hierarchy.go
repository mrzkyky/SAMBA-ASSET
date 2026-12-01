package handlers

import (
	"net/http"
	"strings"

	"asset-management-backend/config"
	"asset-management-backend/models"
	"github.com/gin-gonic/gin"
)

// GetDashboardStats returns dashboard key performance indicators (filtered by branch_id if specified)
func GetDashboardStats(c *gin.Context) {
	branchID := strings.TrimSpace(c.Query("branch_id"))
	var stats models.StatsResponse

	if branchID != "" {
		// Specific Branch Stats
		config.DB.Model(&models.Branch{}).Where("id = ?", branchID).Count(&stats.TotalBranches)
		config.DB.Model(&models.Site{}).Where("branch_id = ?", branchID).Count(&stats.TotalSites)

		// Distinct categories that have assets in this branch
		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ?", branchID).
			Distinct("assets.category_id").
			Count(&stats.TotalCategories)

		// Total asset records
		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ?", branchID).
			Count(&stats.TotalAssets)

		// Sum unit counts
		var unitSum struct {
			TotalUnits int64
		}
		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ?", branchID).
			Select("COALESCE(SUM(assets.unit_count), 0) as total_units").
			Scan(&unitSum)
		stats.TotalUnits = unitSum.TotalUnits

		// Status breakdown
		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ? AND assets.status = ?", branchID, "Aktif").
			Count(&stats.ActiveAssets)

		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ? AND assets.status = ?", branchID, "Nonaktif").
			Count(&stats.InactiveAssets)

		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ? AND (assets.asset_type = 'Pasif' OR assets.status = 'Pasif')", branchID).
			Count(&stats.PassiveAssets)

		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ? AND (assets.status = 'Maintenance' OR assets.condition = 'Perlu Perbaikan' OR assets.status = 'Cadangan')", branchID).
			Count(&stats.MaintenanceAssets)
		stats.BackupAssets = stats.MaintenanceAssets

		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ? AND (assets.status = 'Rusak' OR assets.condition = 'Rusak')", branchID).
			Count(&stats.DamagedAssets)

		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ? AND (assets.ownership = 'Aset Tetap' OR assets.ownership IS NULL OR assets.ownership = '')", branchID).
			Count(&stats.FixedAssets)

		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ? AND assets.ownership = 'Aset Hibah'", branchID).
			Count(&stats.GrantAssets)

		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ? AND assets.ownership = 'Aset Kontrak'", branchID).
			Count(&stats.ContractAssets)

		// Hitung aset & site tanpa Serial Number (None, none, -)
		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ? AND "+MissingSNCondition, branchID).
			Count(&stats.MissingSNAssets)

		config.DB.Model(&models.Asset{}).
			Joins("JOIN sites ON sites.id = assets.site_id").
			Where("sites.branch_id = ? AND "+MissingSNCondition, branchID).
			Distinct("assets.site_id").
			Count(&stats.MissingSNSites)

		// Project stats scoped to branch (supports folder branch_id, primary site_id, and project_sites)
		branchProjWhere := "projects.branch_id = ? OR EXISTS (SELECT 1 FROM sites s WHERE s.id = projects.site_id AND s.branch_id = ?) OR EXISTS (SELECT 1 FROM project_sites ps JOIN sites s2 ON s2.id = ps.site_id WHERE ps.project_id = projects.id AND s2.branch_id = ?)"
		config.DB.Model(&models.Project{}).
			Where(branchProjWhere, branchID, branchID, branchID).
			Count(&stats.TotalProjects)
		config.DB.Model(&models.Project{}).
			Where("("+branchProjWhere+") AND projects.status = ?", branchID, branchID, branchID, "Selesai").
			Count(&stats.CompletedProjects)
		config.DB.Model(&models.Project{}).
			Where("("+branchProjWhere+") AND projects.status = ?", branchID, branchID, branchID, "Dikerjakan").
			Count(&stats.OngoingProjects)
		config.DB.Model(&models.Project{}).
			Where("("+branchProjWhere+") AND projects.status = ?", branchID, branchID, branchID, "Perencanaan").
			Count(&stats.PlannedProjects)
	} else {
		// All Branches (National)
		config.DB.Model(&models.Branch{}).Count(&stats.TotalBranches)
		config.DB.Model(&models.Site{}).Count(&stats.TotalSites)
		config.DB.Model(&models.Category{}).Count(&stats.TotalCategories)
		config.DB.Model(&models.Asset{}).Count(&stats.TotalAssets)

		// Sum unit counts
		var unitSum struct {
			TotalUnits int64
		}
		config.DB.Model(&models.Asset{}).Select("COALESCE(SUM(unit_count), 0) as total_units").Scan(&unitSum)
		stats.TotalUnits = unitSum.TotalUnits

		config.DB.Model(&models.Asset{}).Where("status = ?", "Aktif").Count(&stats.ActiveAssets)
		config.DB.Model(&models.Asset{}).Where("status = ?", "Nonaktif").Count(&stats.InactiveAssets)
		config.DB.Model(&models.Asset{}).Where("asset_type = 'Pasif' OR status = 'Pasif'").Count(&stats.PassiveAssets)
		config.DB.Model(&models.Asset{}).Where("status = 'Maintenance' OR condition = 'Perlu Perbaikan' OR status = 'Cadangan'").Count(&stats.MaintenanceAssets)
		stats.BackupAssets = stats.MaintenanceAssets
		config.DB.Model(&models.Asset{}).Where("status = 'Rusak' OR condition = 'Rusak'").Count(&stats.DamagedAssets)
		config.DB.Model(&models.Asset{}).Where("ownership = 'Aset Tetap' OR ownership IS NULL OR ownership = ''").Count(&stats.FixedAssets)
		config.DB.Model(&models.Asset{}).Where("ownership = 'Aset Hibah'").Count(&stats.GrantAssets)
		config.DB.Model(&models.Asset{}).Where("ownership = 'Aset Kontrak'").Count(&stats.ContractAssets)

		// Hitung aset & site tanpa Serial Number Nasional
		config.DB.Model(&models.Asset{}).
			Where(MissingSNCondition).
			Count(&stats.MissingSNAssets)

		config.DB.Model(&models.Asset{}).
			Where(MissingSNCondition).
			Distinct("site_id").
			Count(&stats.MissingSNSites)

		// National Project stats
		config.DB.Model(&models.Project{}).Count(&stats.TotalProjects)
		config.DB.Model(&models.Project{}).Where("status = ?", "Selesai").Count(&stats.CompletedProjects)
		config.DB.Model(&models.Project{}).Where("status = ?", "Dikerjakan").Count(&stats.OngoingProjects)
		config.DB.Model(&models.Project{}).Where("status = ?", "Perencanaan").Count(&stats.PlannedProjects)
	}

	c.JSON(http.StatusOK, gin.H{"data": stats})
}

// GetHierarchyTree returns structured 4-level hierarchy data for frontend render
func GetHierarchyTree(c *gin.Context) {
	branchID := c.Query("branch_id")

	var branches []models.Branch
	query := config.DB.Order("name ASC")
	if branchID != "" {
		query = query.Where("id = ?", branchID)
	}

	if err := query.Find(&branches).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil hirarki cabang"})
		return
	}

	// Fetch all categories
	var categories []models.Category
	config.DB.Order("name ASC").Find(&categories)

	result := make([]models.BranchHierarchyDTO, 0)

	for _, branch := range branches {
		var sites []models.Site
		config.DB.Where("branch_id = ?", branch.ID).Order("partner_name ASC, site_name ASC").Find(&sites)

		siteGroups := make([]models.SiteGroupDTO, 0)

		for i := range sites {
			// Load projects attached via primary site_id or many-to-many project_sites
			var linkedProjects []models.Project
			config.DB.Model(&models.Project{}).
				Where("site_id = ? OR EXISTS (SELECT 1 FROM project_sites ps WHERE ps.project_id = projects.id AND ps.site_id = ?)", sites[i].ID, sites[i].ID).
				Order("project_group ASC, created_at DESC").
				Find(&linkedProjects)
			sites[i].Projects = linkedProjects
			site := sites[i]
			categoryGroups := make([]models.CategoryGroupDTO, 0)

			for _, cat := range categories {
				var assets []models.Asset
				config.DB.Preload("Segment").Preload("Project").Where("site_id = ? AND category_id = ?", site.ID, cat.ID).
					Order("brand ASC, model ASC").
					Find(&assets)

				// Only add category group if it has assets
				if len(assets) > 0 {
					categoryGroups = append(categoryGroups, models.CategoryGroupDTO{
						Category: cat,
						Assets:   assets,
					})
				}
			}

			siteGroups = append(siteGroups, models.SiteGroupDTO{
				Site:           site,
				CategoryGroups: categoryGroups,
			})
		}

		result = append(result, models.BranchHierarchyDTO{
			Branch:     branch,
			SiteGroups: siteGroups,
		})
	}

	c.JSON(http.StatusOK, gin.H{"data": result})
}
