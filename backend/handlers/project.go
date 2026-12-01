package handlers

import (
	"fmt"
	"net/http"
	"strings"

	"asset-management-backend/config"
	"asset-management-backend/models"
	"github.com/gin-gonic/gin"
)

type ProjectPayload struct {
	SiteID       *uint  `json:"site_id"`
	BranchID     *uint  `json:"branch_id"`
	SiteIDs      []uint `json:"site_ids"`
	AssetIDs     []uint `json:"asset_ids"`
	ProjectCode  string `json:"project_code"`
	Name         string `json:"name"`
	ProjectGroup string `json:"project_group"`
	Status       string `json:"status"`
	StartDate    string `json:"start_date"`
	EndDate      string `json:"end_date"`
	PICName      string `json:"pic_name"`
	Description  string `json:"description"`
}

type AssignSitesRequest struct {
	SiteIDs []uint `json:"site_ids"`
	Mode    string `json:"mode"` // "add" (default) or "replace"
}

type AssignAssetsRequest struct {
	AssetIDs []uint `json:"asset_ids"`
}

func preloadProject(id uint) models.Project {
	var proj models.Project
	config.DB.Preload("Site.Branch").
		Preload("Branch").
		Preload("Sites.Branch").
		Preload("Assets.Category").
		Preload("Assets.Site.Branch").
		Preload("Assets.Segment").
		First(&proj, id)
	return proj
}

// GetProjects returns projects with optional filtering by branch_id, site_id, status, project_group, or search query q
func GetProjects(c *gin.Context) {
	branchID := strings.TrimSpace(c.Query("branch_id"))
	siteID := strings.TrimSpace(c.Query("site_id"))
	status := strings.TrimSpace(c.Query("status"))
	projectGroup := strings.TrimSpace(c.Query("project_group"))
	search := strings.TrimSpace(c.Query("q"))

	query := config.DB.Model(&models.Project{}).
		Preload("Site.Branch").
		Preload("Branch").
		Preload("Sites.Branch").
		Preload("Assets.Category").
		Preload("Assets.Site.Branch").
		Preload("Assets.Segment")

	if branchID != "" {
		query = query.Where(
			"projects.branch_id = ? OR EXISTS (SELECT 1 FROM sites s WHERE s.id = projects.site_id AND s.branch_id = ?) OR EXISTS (SELECT 1 FROM project_sites ps JOIN sites s2 ON s2.id = ps.site_id WHERE ps.project_id = projects.id AND s2.branch_id = ?)",
			branchID, branchID, branchID,
		)
	}
	if siteID != "" {
		query = query.Where(
			"projects.site_id = ? OR EXISTS (SELECT 1 FROM project_sites ps WHERE ps.project_id = projects.id AND ps.site_id = ?)",
			siteID, siteID,
		)
	}
	if status != "" {
		query = query.Where("projects.status = ?", status)
	}
	if projectGroup != "" {
		query = query.Where("projects.project_group = ?", projectGroup)
	}
	if search != "" {
		p := "%" + strings.ToLower(search) + "%"
		query = query.Where(
			"LOWER(projects.name) LIKE ? OR LOWER(projects.project_code) LIKE ? OR LOWER(projects.project_group) LIKE ? OR LOWER(projects.pic_name) LIKE ? OR LOWER(projects.description) LIKE ? OR EXISTS (SELECT 1 FROM project_sites ps JOIN sites s ON s.id = ps.site_id LEFT JOIN branches b ON b.id = s.branch_id WHERE ps.project_id = projects.id AND (LOWER(s.site_name) LIKE ? OR LOWER(s.partner_name) LIKE ? OR LOWER(b.name) LIKE ?))",
			p, p, p, p, p, p, p, p,
		)
	}

	var projects []models.Project
	if err := query.Order("projects.project_group ASC, projects.created_at DESC").Find(&projects).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil data daftar project"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": projects})
}

// GetProjectGroups returns distinct project_group labels combined with standard recommendations
func GetProjectGroups(c *gin.Context) {
	var dbGroups []string
	config.DB.Model(&models.Project{}).
		Where("project_group IS NOT NULL AND TRIM(project_group) <> ''").
		Distinct("project_group").
		Order("project_group ASC").
		Pluck("project_group", &dbGroups)

	defaults := []string{
		"Instalasi Baru",
		"Migrasi & Upgrade",
		"Ekspansi Jaringan",
		"Maintenance & Perbaikan",
		"Managed Service",
		"Corporate Rollout",
		"Umum",
	}

	seen := make(map[string]bool)
	result := make([]string, 0)
	for _, g := range dbGroups {
		trimmed := strings.TrimSpace(g)
		if trimmed != "" && !seen[strings.ToLower(trimmed)] {
			seen[strings.ToLower(trimmed)] = true
			result = append(result, trimmed)
		}
	}
	for _, g := range defaults {
		if !seen[strings.ToLower(g)] {
			seen[strings.ToLower(g)] = true
			result = append(result, g)
		}
	}

	c.JSON(http.StatusOK, gin.H{"data": result})
}

// CreateProject creates a new project folder (Site is optional; supports multi-site & asset assignment)
func CreateProject(c *gin.Context) {
	var input ProjectPayload
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Data project tidak valid: " + err.Error()})
		return
	}

	input.Name = strings.TrimSpace(input.Name)
	if input.Name == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nama Project wajib diisi"})
		return
	}
	if strings.TrimSpace(input.ProjectGroup) == "" {
		input.ProjectGroup = "Umum"
	} else {
		input.ProjectGroup = strings.TrimSpace(input.ProjectGroup)
	}
	if strings.TrimSpace(input.Status) == "" {
		input.Status = "Dikerjakan"
	}

	// Build deduplicated list of SiteIDs
	siteIDSet := make(map[uint]bool)
	orderedSiteIDs := make([]uint, 0)
	if input.SiteID != nil && *input.SiteID > 0 {
		siteIDSet[*input.SiteID] = true
		orderedSiteIDs = append(orderedSiteIDs, *input.SiteID)
	}
	for _, sid := range input.SiteIDs {
		if sid > 0 && !siteIDSet[sid] {
			siteIDSet[sid] = true
			orderedSiteIDs = append(orderedSiteIDs, sid)
		}
	}

	var primarySiteID *uint
	if len(orderedSiteIDs) > 0 {
		first := orderedSiteIDs[0]
		primarySiteID = &first
	}

	var branchID *uint
	if input.BranchID != nil && *input.BranchID > 0 {
		b := *input.BranchID
		branchID = &b
	} else if primarySiteID != nil {
		var site models.Site
		if err := config.DB.First(&site, *primarySiteID).Error; err == nil {
			b := site.BranchID
			branchID = &b
		}
	}

	project := models.Project{
		SiteID:       primarySiteID,
		BranchID:     branchID,
		ProjectCode:  strings.TrimSpace(input.ProjectCode),
		Name:         input.Name,
		ProjectGroup: input.ProjectGroup,
		Status:       strings.TrimSpace(input.Status),
		StartDate:    strings.TrimSpace(input.StartDate),
		EndDate:      strings.TrimSpace(input.EndDate),
		PICName:      strings.TrimSpace(input.PICName),
		Description:  strings.TrimSpace(input.Description),
	}

	if err := config.DB.Create(&project).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menambahkan project baru"})
		return
	}

	// Link sites in project_sites join table
	if len(orderedSiteIDs) > 0 {
		var sites []models.Site
		config.DB.Where("id IN ?", orderedSiteIDs).Find(&sites)
		if len(sites) > 0 {
			_ = config.DB.Model(&project).Association("Sites").Replace(sites)
		}
	}

	// Link any pre-selected existing assets to this project
	if len(input.AssetIDs) > 0 {
		_ = config.DB.Model(&models.Asset{}).Where("id IN ?", input.AssetIDs).Update("project_id", project.ID).Error
	}

	created := preloadProject(project.ID)

	uid, uname := getUserContext(c)
	config.RecordAuditLog(uid, uname, "TAMBAH PROJECT", fmt.Sprintf("Membuat folder project '%s' (Kelompok: %s, Status: %s, %d Site)", created.Name, created.ProjectGroup, created.Status, len(created.Sites)), c.ClientIP())

	c.JSON(http.StatusCreated, gin.H{"message": "Project berhasil ditambahkan", "data": created})
}

// UpdateProject updates an existing project (including status, group, dates, multi-sites, etc.)
func UpdateProject(c *gin.Context) {
	id := c.Param("id")
	var project models.Project
	if err := config.DB.First(&project, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Project tidak ditemukan"})
		return
	}

	var input ProjectPayload
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format data project tidak valid: " + err.Error()})
		return
	}

	if strings.TrimSpace(input.Name) != "" {
		project.Name = strings.TrimSpace(input.Name)
	}
	project.ProjectCode = strings.TrimSpace(input.ProjectCode)
	if strings.TrimSpace(input.ProjectGroup) != "" {
		project.ProjectGroup = strings.TrimSpace(input.ProjectGroup)
	} else if project.ProjectGroup == "" {
		project.ProjectGroup = "Umum"
	}
	if strings.TrimSpace(input.Status) != "" {
		project.Status = strings.TrimSpace(input.Status)
	}
	project.StartDate = strings.TrimSpace(input.StartDate)
	project.EndDate = strings.TrimSpace(input.EndDate)
	project.PICName = strings.TrimSpace(input.PICName)
	project.Description = strings.TrimSpace(input.Description)

	if input.BranchID != nil {
		if *input.BranchID == 0 {
			project.BranchID = nil
		} else {
			b := *input.BranchID
			project.BranchID = &b
		}
	}

	if input.SiteIDs != nil {
		if len(input.SiteIDs) > 0 {
			first := input.SiteIDs[0]
			project.SiteID = &first
			var sites []models.Site
			config.DB.Where("id IN ?", input.SiteIDs).Find(&sites)
			_ = config.DB.Model(&project).Association("Sites").Replace(sites)
		} else if input.SiteID == nil {
			project.SiteID = nil
			_ = config.DB.Model(&project).Association("Sites").Clear()
		}
	} else if input.SiteID != nil && *input.SiteID > 0 {
		s := *input.SiteID
		project.SiteID = &s
		var site models.Site
		if err := config.DB.First(&site, s).Error; err == nil {
			_ = config.DB.Model(&project).Association("Sites").Append(&site)
		}
	}

	if err := config.DB.Save(&project).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memperbarui project"})
		return
	}

	updated := preloadProject(project.ID)

	uid, uname := getUserContext(c)
	config.RecordAuditLog(uid, uname, "UPDATE PROJECT", fmt.Sprintf("Memperbarui project '%s' (Kelompok: %s, Status: %s)", updated.Name, updated.ProjectGroup, updated.Status), c.ClientIP())

	c.JSON(http.StatusOK, gin.H{"message": "Project berhasil diperbarui", "data": updated})
}

// AssignSitesToProject links one or more existing Sites to a Project
func AssignSitesToProject(c *gin.Context) {
	id := c.Param("id")
	var project models.Project
	if err := config.DB.First(&project, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Project tidak ditemukan"})
		return
	}

	var req AssignSitesRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Daftar site_ids tidak valid"})
		return
	}

	var sites []models.Site
	if len(req.SiteIDs) > 0 {
		config.DB.Where("id IN ?", req.SiteIDs).Find(&sites)
	}

	if req.Mode == "replace" {
		_ = config.DB.Model(&project).Association("Sites").Replace(sites)
		if len(sites) > 0 {
			first := sites[0].ID
			project.SiteID = &first
		} else {
			project.SiteID = nil
		}
		config.DB.Save(&project)
	} else {
		if len(sites) > 0 {
			_ = config.DB.Model(&project).Association("Sites").Append(sites)
			if project.SiteID == nil {
				first := sites[0].ID
				project.SiteID = &first
				config.DB.Save(&project)
			}
		}
	}

	updated := preloadProject(project.ID)
	uid, uname := getUserContext(c)
	config.RecordAuditLog(uid, uname, "KELOMPOKKAN SITE KE PROJECT", fmt.Sprintf("Menambahkan %d site ke project '%s'", len(sites), updated.Name), c.ClientIP())

	c.JSON(http.StatusOK, gin.H{"message": "Site berhasil dikelompokkan ke project", "data": updated})
}

// RemoveSiteFromProject removes a site association from a project (site itself is kept)
func RemoveSiteFromProject(c *gin.Context) {
	id := c.Param("id")
	siteId := c.Param("siteId")
	var project models.Project
	if err := config.DB.First(&project, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Project tidak ditemukan"})
		return
	}
	var site models.Site
	if err := config.DB.First(&site, siteId).Error; err == nil {
		_ = config.DB.Model(&project).Association("Sites").Delete(&site)
		if project.SiteID != nil && *project.SiteID == site.ID {
			var remaining []models.Site
			_ = config.DB.Model(&project).Association("Sites").Find(&remaining)
			if len(remaining) > 0 {
				next := remaining[0].ID
				project.SiteID = &next
			} else {
				project.SiteID = nil
			}
			config.DB.Save(&project)
		}
	}
	updated := preloadProject(project.ID)
	c.JSON(http.StatusOK, gin.H{"message": "Site dilepas dari project", "data": updated})
}

// AssignAssetsToProject groups existing assets under a Project (and auto-attaches their sites)
func AssignAssetsToProject(c *gin.Context) {
	id := c.Param("id")
	var project models.Project
	if err := config.DB.First(&project, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Project tidak ditemukan"})
		return
	}

	var req AssignAssetsRequest
	if err := c.ShouldBindJSON(&req); err != nil || len(req.AssetIDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Pilih minimal satu aset/barang untuk dikelompokkan"})
		return
	}

	if err := config.DB.Model(&models.Asset{}).Where("id IN ?", req.AssetIDs).Update("project_id", project.ID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengelompokkan aset ke project"})
		return
	}

	// Ensure sites of those assets are also linked to project_sites cleanly
	var siteIDs []uint
	config.DB.Model(&models.Asset{}).Where("id IN ?", req.AssetIDs).Distinct("site_id").Pluck("site_id", &siteIDs)
	if len(siteIDs) > 0 {
		var sites []models.Site
		config.DB.Where("id IN ?", siteIDs).Find(&sites)
		if len(sites) > 0 {
			_ = config.DB.Model(&project).Association("Sites").Append(sites)
			if project.SiteID == nil {
				first := sites[0].ID
				project.SiteID = &first
				config.DB.Save(&project)
			}
		}
	}

	updated := preloadProject(project.ID)
	uid, uname := getUserContext(c)
	config.RecordAuditLog(uid, uname, "KELOMPOKKAN ASET KE PROJECT", fmt.Sprintf("Mengelompokkan %d barang/aset ke project '%s'", len(req.AssetIDs), updated.Name), c.ClientIP())

	c.JSON(http.StatusOK, gin.H{"message": fmt.Sprintf("%d perangkat berhasil dikelompokkan ke project!", len(req.AssetIDs)), "data": updated})
}

// RemoveAssetFromProject unlinks an asset from a project without deleting the asset
func RemoveAssetFromProject(c *gin.Context) {
	id := c.Param("id")
	assetId := c.Param("assetId")
	var project models.Project
	if err := config.DB.First(&project, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Project tidak ditemukan"})
		return
	}
	_ = config.DB.Model(&models.Asset{}).Where("id = ? AND project_id = ?", assetId, project.ID).Update("project_id", nil).Error
	updated := preloadProject(project.ID)
	c.JSON(http.StatusOK, gin.H{"message": "Perangkat dilepas dari folder project", "data": updated})
}

// DeleteProject deletes a project (linked assets have project_id set to NULL safely)
func DeleteProject(c *gin.Context) {
	id := c.Param("id")
	var project models.Project
	if err := config.DB.First(&project, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Project tidak ditemukan"})
		return
	}

	_ = config.DB.Model(&models.Asset{}).Where("project_id = ?", project.ID).Update("project_id", nil).Error
	_ = config.DB.Model(&project).Association("Sites").Clear()

	if err := config.DB.Delete(&project).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menghapus project"})
		return
	}

	uid, uname := getUserContext(c)
	config.RecordAuditLog(uid, uname, "HAPUS PROJECT", fmt.Sprintf("Menghapus project '%s' (ID: %d)", project.Name, project.ID), c.ClientIP())

	c.JSON(http.StatusOK, gin.H{"message": "Project berhasil dihapus"})
}
