package handlers

import (
	"net/http"
	"strings"

	"asset-management-backend/config"
	"asset-management-backend/models"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type SiteProjectInput struct {
	ProjectCode  string `json:"project_code"`
	Name         string `json:"name"`
	ProjectGroup string `json:"project_group"`
	Status       string `json:"status"`
	StartDate    string `json:"start_date"`
	EndDate      string `json:"end_date"`
	PICName      string `json:"pic_name"`
	Description  string `json:"description"`
}

type SitePayload struct {
	BranchID    uint               `json:"branch_id" binding:"required"`
	PartnerName string             `json:"partner_name" binding:"required"`
	SiteName    string             `json:"site_name" binding:"required"`
	Address     string             `json:"address"`
	Projects    []SiteProjectInput `json:"projects"`
}

// GetSites returns sites, optionally filtered by branch_id, preloading Branch and Projects
func GetSites(c *gin.Context) {
	branchID := c.Query("branch_id")
	var sites []models.Site

	query := config.DB.Preload("Branch").
		Preload("Projects", func(db *gorm.DB) *gorm.DB {
			return db.Order("project_group ASC, created_at DESC")
		}).
		Order("site_name ASC")
	if branchID != "" {
		query = query.Where("branch_id = ?", branchID)
	}

	if err := query.Find(&sites).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil data mitra/site"})
		return
	}

	// Attach multi-site projects via project_sites as well so sites show all linked projects
	for i := range sites {
		var linked []models.Project
		config.DB.Model(&models.Project{}).
			Where("site_id = ? OR EXISTS (SELECT 1 FROM project_sites ps WHERE ps.project_id = projects.id AND ps.site_id = ?)", sites[i].ID, sites[i].ID).
			Order("project_group ASC, created_at DESC").
			Find(&linked)
		sites[i].Projects = linked
	}

	c.JSON(http.StatusOK, gin.H{"data": sites})
}

// CreateSite creates a new site/mitra under a branch and optionally attaches initial projects
func CreateSite(c *gin.Context) {
	var input SitePayload
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	site := models.Site{
		BranchID:    input.BranchID,
		PartnerName: strings.TrimSpace(input.PartnerName),
		SiteName:    strings.TrimSpace(input.SiteName),
		Address:     strings.TrimSpace(input.Address),
	}

	if err := config.DB.Create(&site).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Gagal membuat site"})
		return
	}

	// Optional initial projects created alongside the new Site
	for _, p := range input.Projects {
		pName := strings.TrimSpace(p.Name)
		if pName == "" {
			continue
		}
		pGroup := strings.TrimSpace(p.ProjectGroup)
		if pGroup == "" {
			pGroup = "Umum"
		}
		pStatus := strings.TrimSpace(p.Status)
		if pStatus == "" {
			pStatus = "Selesai"
		}
		sid := site.ID
		proj := models.Project{
			SiteID:       &sid,
			BranchID:     &site.BranchID,
			ProjectCode:  strings.TrimSpace(p.ProjectCode),
			Name:         pName,
			ProjectGroup: pGroup,
			Status:       pStatus,
			StartDate:    strings.TrimSpace(p.StartDate),
			EndDate:      strings.TrimSpace(p.EndDate),
			PICName:      strings.TrimSpace(p.PICName),
			Description:  strings.TrimSpace(p.Description),
		}
		if err := config.DB.Create(&proj).Error; err == nil {
			_ = config.DB.Model(&proj).Association("Sites").Append(&site)
		}
	}

	config.DB.Preload("Branch").Preload("Projects").First(&site, site.ID)
	c.JSON(http.StatusCreated, gin.H{"message": "Site berhasil ditambahkan", "data": site})
}

// UpdateSite updates an existing site
func UpdateSite(c *gin.Context) {
	id := c.Param("id")
	var site models.Site
	if err := config.DB.First(&site, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Site tidak ditemukan"})
		return
	}

	var input models.Site
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	site.BranchID = input.BranchID
	site.PartnerName = strings.TrimSpace(input.PartnerName)
	site.SiteName = strings.TrimSpace(input.SiteName)
	site.Address = strings.TrimSpace(input.Address)

	if err := config.DB.Save(&site).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memperbarui site"})
		return
	}

	config.DB.Preload("Branch").Preload("Projects").First(&site, site.ID)
	c.JSON(http.StatusOK, gin.H{"message": "Site berhasil diperbarui", "data": site})
}

// DeleteSite deletes a site
func DeleteSite(c *gin.Context) {
	id := c.Param("id")
	if err := config.DB.Delete(&models.Site{}, id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menghapus site"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Site berhasil dihapus"})
}
