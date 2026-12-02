package handlers

import (
	"net/http"
	"strconv"
	"strings"

	"asset-management-backend/config"
	"asset-management-backend/models"
	"github.com/gin-gonic/gin"
)

func isAuditSuperUser(c *gin.Context) bool {
	roleVal, _ := c.Get("user_role")
	usernameVal, _ := c.Get("username")
	role, _ := roleVal.(string)
	username, _ := usernameVal.(string)
	return role == "Super User" || username == "admin"
}

// GetAuditLogs returns audit log history with attached user profile snapshots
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
	if err := query.Preload("User.Branch").
		Order("created_at DESC").
		Limit(limit).
		Offset(offset).
		Find(&logs).Error; err != nil {
		// Fallback without preload if user association fails
		config.DB.Model(&models.AuditLog{}).
			Order("created_at DESC").
			Limit(limit).
			Offset(offset).
			Find(&logs)
	}

	// Fallback user lookup by username for legacy logs that did not store user_id
	missingUsernames := make([]string, 0)
	seenNames := make(map[string]bool)
	for _, entry := range logs {
		if entry.User == nil && entry.Username != "" && !strings.EqualFold(entry.Username, "System") {
			lower := strings.ToLower(strings.TrimSpace(entry.Username))
			if lower != "" && !seenNames[lower] {
				seenNames[lower] = true
				missingUsernames = append(missingUsernames, lower)
			}
		}
	}

	userByLowerName := make(map[string]*models.User)
	if len(missingUsernames) > 0 {
		var matchedUsers []models.User
		if err := config.DB.Preload("Branch").Where("LOWER(username) IN ?", missingUsernames).Find(&matchedUsers).Error; err == nil {
			for i := range matchedUsers {
				u := matchedUsers[i]
				userByLowerName[strings.ToLower(u.Username)] = &u
			}
		}
	}

	includeEmail := isAuditSuperUser(c)
	for i := range logs {
		if logs[i].User == nil && logs[i].Username != "" {
			if matched, ok := userByLowerName[strings.ToLower(strings.TrimSpace(logs[i].Username))]; ok {
				userCopy := *matched
				logs[i].User = &userCopy
			}
		}
		if logs[i].User != nil && !includeEmail {
			sanitized := *logs[i].User
			sanitized.Email = ""
			logs[i].User = &sanitized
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
