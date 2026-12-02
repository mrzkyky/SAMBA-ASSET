package handlers

import (
	"net/http"
	"strconv"
	"strings"

	"asset-management-backend/config"
	"asset-management-backend/models"
	"github.com/gin-gonic/gin"
)

// GetAuditLogs returns audit log history along with safe actor profile & avatar info
func GetAuditLogs(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "30"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 30
	}
	offset := (page - 1) * limit

	query := config.DB.Model(&models.AuditLog{})

	actionFilter := c.Query("action")
	if actionFilter != "" {
		query = query.Where("action = ?", actionFilter)
	}

	search := c.Query("q")
	if search != "" {
		pattern := "%" + search + "%"
		query = query.Where("action ILIKE ? OR details ILIKE ? OR username ILIKE ?", pattern, pattern, pattern)
	}

	var total int64
	query.Count(&total)

	var logs []models.AuditLog
	if err := query.Preload("User").
		Preload("User.Branch").
		Order("created_at DESC").
		Limit(limit).
		Offset(offset).
		Find(&logs).Error; err != nil {
		query.Order("created_at DESC").
			Limit(limit).
			Offset(offset).
			Find(&logs)
	}

	// Fallback lookup by username for historical logs whose user_id is null
	missingNames := make([]string, 0)
	seenNames := make(map[string]bool)
	for _, l := range logs {
		if l.User == nil && strings.TrimSpace(l.Username) != "" {
			lower := strings.ToLower(strings.TrimSpace(l.Username))
			if !seenNames[lower] {
				seenNames[lower] = true
				missingNames = append(missingNames, lower)
			}
		}
	}

	userByLowerName := make(map[string]models.User)
	if len(missingNames) > 0 {
		var fallbackUsers []models.User
		if err := config.DB.Preload("Branch").
			Where("LOWER(username) IN ?", missingNames).
			Find(&fallbackUsers).Error; err == nil {
			for _, u := range fallbackUsers {
				userByLowerName[strings.ToLower(strings.TrimSpace(u.Username))] = u
			}
		}
	}

	includeFullEmail := isViewerSuperUser(c)
	roleVal, _ := c.Get("user_role")
	userRole, _ := roleVal.(string)
	isAuditor := userRole == "Auditor" && !includeFullEmail

	for i := range logs {
		var matchedUser *models.User
		if logs[i].User != nil {
			matchedUser = logs[i].User
		} else if u, ok := userByLowerName[strings.ToLower(strings.TrimSpace(logs[i].Username))]; ok {
			uCopy := u
			matchedUser = &uCopy
		}

		if matchedUser != nil {
			dto := BuildUserDirectoryDTO(*matchedUser, includeFullEmail)
			logs[i].ActorProfile = &dto
		}
		// Never expose full User struct (e.g. raw email) outside ActorProfile DTO
		logs[i].User = nil
		if isAuditor {
			logs[i].IPAddress = ""
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"data":        logs,
		"total":       total,
		"page":        page,
		"limit":       limit,
		"total_pages": (total + int64(limit) - 1) / int64(limit),
	})
}
