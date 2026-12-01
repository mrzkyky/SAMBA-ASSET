package handlers

import (
	"fmt"
	"net/http"
	"strings"

	"asset-management-backend/config"
	"asset-management-backend/models"
	"github.com/gin-gonic/gin"
)

// GetProjects returns projects with optional filtering by branch_id, site_id, status, project_group, or search query q
func GetProjects(c *gin.Context) {
	branchID := strings.TrimSpace(c.Query("branch_id"))
	siteID := strings.TrimSpace(c.Query("site_id"))
	status := strings.TrimSpace(c.Query("status"))
	projectGroup := strings.TrimSpace(c.Query("project_group"))
	search := strings.TrimSpace(c.Query("q"))

	query := config.DB.Model(&models.Project{}).
		Preload("Site.Branch")

	if branchID != "" || search != "" {
		query = query.Joins("LEFT JOIN sites ON sites.id = projects.site_id").
			Joins("LEFT JOIN branches ON branches.id = sites.branch_id")
	}

	if branchID != "" {
		query = query.Where("sites.branch_id = ?", branchID)
	}
	if siteID != "" {
		query = query.Where("projects.site_id = ?", siteID)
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
			"LOWER(projects.name) LIKE ? OR LOWER(projects.project_code) LIKE ? OR LOWER(projects.project_group) LIKE ? OR LOWER(projects.pic_name) LIKE ? OR LOWER(projects.description) LIKE ? OR LOWER(sites.site_name) LIKE ? OR LOWER(sites.partner_name) LIKE ? OR LOWER(branches.name) LIKE ?",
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

// CreateProject creates a new project under a specific site
func CreateProject(c *gin.Context) {
	var input models.Project
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Data project tidak valid: " + err.Error()})
		return
	}

	input.Name = strings.TrimSpace(input.Name)
	if input.Name == "" || input.SiteID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Site dan Nama Project wajib diisi"})
		return
	}
	if strings.TrimSpace(input.ProjectGroup) == "" {
		input.ProjectGroup = "Umum"
	} else {
		input.ProjectGroup = strings.TrimSpace(input.ProjectGroup)
	}
	if strings.TrimSpace(input.Status) == "" {
		input.Status = "Selesai"
	}

	if err := config.DB.Create(&input).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menambahkan project baru"})
		return
	}

	config.DB.Preload("Site.Branch").First(&input, input.ID)

	uid, uname := getUserContext(c)
	siteLabel := ""
	if input.Site != nil {
		siteLabel = fmt.Sprintf(" di Site %s - %s", input.Site.PartnerName, input.Site.SiteName)
	}
	config.RecordAuditLog(uid, uname, "TAMBAH PROJECT", fmt.Sprintf("Menambahkan project '%s' (Kelompok: %s, Status: %s)%s", input.Name, input.ProjectGroup, input.Status, siteLabel), c.ClientIP())

	c.JSON(http.StatusCreated, gin.H{"message": "Project berhasil ditambahkan", "data": input})
}

// UpdateProject updates an existing project (including status, group, site, or metadata)
func UpdateProject(c *gin.Context) {
	id := c.Param("id")
	var project models.Project
	if err := config.DB.First(&project, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Project tidak ditemukan"})
		return
	}

	var input models.Project
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format data project tidak valid: " + err.Error()})
		return
	}

	if input.SiteID != 0 {
		project.SiteID = input.SiteID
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

	if err := config.DB.Save(&project).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memperbarui project"})
		return
	}

	config.DB.Preload("Site.Branch").First(&project, project.ID)

	uid, uname := getUserContext(c)
	config.RecordAuditLog(uid, uname, "UPDATE PROJECT", fmt.Sprintf("Memperbarui project '%s' (Kelompok: %s, Status: %s)", project.Name, project.ProjectGroup, project.Status), c.ClientIP())

	c.JSON(http.StatusOK, gin.H{"message": "Project berhasil diperbarui", "data": project})
}

// DeleteProject deletes a project (linked assets have project_id set to NULL safely)
func DeleteProject(c *gin.Context) {
	id := c.Param("id")
	var project models.Project
	if err := config.DB.First(&project, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Project tidak ditemukan"})
		return
	}

	// Safely unlink any assets referencing this project
	_ = config.DB.Model(&models.Asset{}).Where("project_id = ?", project.ID).Update("project_id", nil).Error

	if err := config.DB.Delete(&project).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menghapus project"})
		return
	}

	uid, uname := getUserContext(c)
	config.RecordAuditLog(uid, uname, "HAPUS PROJECT", fmt.Sprintf("Menghapus project '%s' (ID: %d)", project.Name, project.ID), c.ClientIP())

	c.JSON(http.StatusOK, gin.H{"message": "Project berhasil dihapus"})
}
