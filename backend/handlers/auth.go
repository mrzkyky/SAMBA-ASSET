package handlers

import (
	"crypto/rand"
	"fmt"
	"math/big"
	"net/http"
	"strings"
	"time"

	"asset-management-backend/config"
	"asset-management-backend/models"
	"asset-management-backend/utils"
	"github.com/gin-gonic/gin"
)

// generateSecureOTP generates a 6-digit numeric OTP string
func generateSecureOTP() string {
	nBig, err := rand.Int(rand.Reader, big.NewInt(900000))
	if err != nil {
		return "789123"
	}
	return fmt.Sprintf("%06d", nBig.Int64()+100000)
}

// Register registers a new user with default Auditor (read-only) role and dispatches Google SMTP OTP
func Register(c *gin.Context) {
	var input models.RegisterRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Data registrasi tidak lengkap atau format email tidak valid", "debug": err.Error()})
		return
	}

	input.Username = strings.TrimSpace(input.Username)
	input.Email = strings.TrimSpace(strings.ToLower(input.Email))

	// Check if username or email already exists
	var existingUser models.User
	if err := config.DB.Where("username = ? OR email = ?", input.Username, input.Email).First(&existingUser).Error; err == nil {
		// If the account is already active and verified, reject duplicate
		if existingUser.IsVerified {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Username atau Email sudah terdaftar dan aktif. Silakan langsung masuk (login) atau gunakan email lain."})
			return
		}

		// If user exists BUT NOT VERIFIED yet, update pending registration with fresh credentials & new OTP
		hashedPassword, err := utils.HashPassword(input.Password)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengenkripsi password"})
			return
		}

		otpCode := generateSecureOTP()
		expiresAt := time.Now().Add(15 * time.Minute)

		existingUser.Username = input.Username
		existingUser.Email = input.Email
		existingUser.PasswordHash = hashedPassword
		existingUser.Role = "Auditor"
		existingUser.BranchID = input.BranchID
		existingUser.VerificationOTP = otpCode
		existingUser.OTPExpiresAt = &expiresAt

		if err := config.DB.Save(&existingUser).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memperbarui data pendaftaran"})
			return
		}

		// Dispatch fresh OTP email in background
		go func(toEmail, username, otp string) {
			_ = utils.SendOTPEmail(toEmail, username, otp)
		}(existingUser.Email, existingUser.Username, otpCode)

		c.JSON(http.StatusOK, gin.H{
			"message": "Pendaftaran diperbarui! Kode verifikasi (OTP) 6-digit baru telah dikirim ke email Anda.",
			"data": gin.H{
				"email":    existingUser.Email,
				"username": existingUser.Username,
			},
		})
		return
	}

	hashedPassword, err := utils.HashPassword(input.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengenkripsi password"})
		return
	}

	otpCode := generateSecureOTP()
	expiresAt := time.Now().Add(15 * time.Minute)

	user := models.User{
		Username:        input.Username,
		Email:           input.Email,
		PasswordHash:    hashedPassword,
		Role:            "Auditor", // Default restricted role upon self-registration
		BranchID:        input.BranchID,
		IsVerified:      false,
		VerificationOTP: otpCode,
		OTPExpiresAt:    &expiresAt,
	}

	if err := config.DB.Create(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menyimpan pendaftaran akun", "debug": err.Error()})
		return
	}

	// Dispatch OTP Email in background
	go func(toEmail, username, otp string) {
		_ = utils.SendOTPEmail(toEmail, username, otp)
	}(user.Email, user.Username, otpCode)

	c.JSON(http.StatusCreated, gin.H{
		"message": "Pendaftaran berhasil! Kode verifikasi (OTP) 6-digit telah dikirim ke alamat email Anda.",
		"data": gin.H{
			"email":    user.Email,
			"username": user.Username,
		},
	})
}

// VerifyEmail verifies the 6-digit OTP code and activates the user account
func VerifyEmail(c *gin.Context) {
	var input models.VerifyEmailRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Email dan Kode OTP wajib diisi"})
		return
	}

	input.Email = strings.TrimSpace(strings.ToLower(input.Email))
	input.OTP = strings.TrimSpace(input.OTP)

	var user models.User
	if err := config.DB.Preload("Branch").Where("email = ?", input.Email).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Akun dengan email tersebut tidak ditemukan"})
		return
	}

	if user.IsVerified {
		c.JSON(http.StatusOK, gin.H{"message": "Akun sudah terverifikasi sebelumnya. Silakan langsung login."})
		return
	}

	if user.VerificationOTP == "" || user.VerificationOTP != input.OTP {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Kode OTP salah atau tidak valid. Periksa kembali email Anda."})
		return
	}

	if user.OTPExpiresAt != nil && time.Now().After(*user.OTPExpiresAt) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Kode OTP sudah kadaluwarsa (lebih dari 15 menit). Silakan minta kode OTP baru."})
		return
	}

	// Mark verified and clear OTP
	user.IsVerified = true
	user.VerificationOTP = ""
	user.OTPExpiresAt = nil
	if err := config.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengaktifkan akun"})
		return
	}

	// Generate auto-login JWT token
	token, err := utils.GenerateToken(user.ID, user.Username, user.Role, user.BranchID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Akun aktif, namun gagal membuat token sesi otomatis"})
		return
	}

	userDTO := models.UserDTO{
		ID:         user.ID,
		Username:   user.Username,
		Email:      user.Email,
		Role:       user.Role,
		BranchID:   user.BranchID,
		Branch:     user.Branch,
		Avatar:     user.Avatar,
		IsVerified: user.IsVerified,
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Akun Anda berhasil diverifikasi dan diaktifkan!",
		"data": models.LoginResponse{
			Token: token,
			User:  userDTO,
		},
	})
}

// ResendOTP generates a new OTP and sends it to the user's email
func ResendOTP(c *gin.Context) {
	var input models.ResendOTPRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Alamat email wajib diisi"})
		return
	}

	input.Email = strings.TrimSpace(strings.ToLower(input.Email))

	var user models.User
	if err := config.DB.Where("email = ?", input.Email).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Email tidak ditemukan"})
		return
	}

	if user.IsVerified {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Akun ini sudah terverifikasi aktif"})
		return
	}

	otpCode := generateSecureOTP()
	expiresAt := time.Now().Add(15 * time.Minute)

	user.VerificationOTP = otpCode
	user.OTPExpiresAt = &expiresAt
	config.DB.Save(&user)

	go func(toEmail, username, otp string) {
		_ = utils.SendOTPEmail(toEmail, username, otp)
	}(user.Email, user.Username, otpCode)

	c.JSON(http.StatusOK, gin.H{
		"message": fmt.Sprintf("Kode OTP baru berhasil dikirim ke %s. Berlaku 15 menit.", user.Email),
	})
}

// Login verifies username/email & password, enforcing verified account status
func Login(c *gin.Context) {
	var input models.LoginRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format data login tidak valid", "debug": err.Error()})
		return
	}

	input.Username = strings.TrimSpace(input.Username)

	var user models.User
	// Allow login with either Username or Email
	if err := config.DB.Preload("Branch").Where("username = ? OR email = ?", input.Username, strings.ToLower(input.Username)).First(&user).Error; err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "Akun tidak ditemukan. Periksa kembali username atau email Anda.",
		})
		return
	}

	if !utils.CheckPasswordHash(input.Password, user.PasswordHash) {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "Password salah.",
		})
		return
	}

	// Check if account is verified
	if !user.IsVerified {
		c.JSON(http.StatusForbidden, gin.H{
			"error":          "Akun Anda belum diverifikasi. Silakan masukkan kode OTP yang telah dikirim ke email.",
			"is_unverified":  true,
			"email":          user.Email,
			"username":       user.Username,
		})
		return
	}

	token, err := utils.GenerateToken(user.ID, user.Username, user.Role, user.BranchID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal membuat token autentikasi"})
		return
	}

	userDTO := models.UserDTO{
		ID:         user.ID,
		Username:   user.Username,
		Email:      user.Email,
		Role:       user.Role,
		BranchID:   user.BranchID,
		Branch:     user.Branch,
		Avatar:     user.Avatar,
		IsVerified: user.IsVerified,
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Login berhasil",
		"data": models.LoginResponse{
			Token: token,
			User:  userDTO,
		},
	})
}

// GetProfile returns current logged in user details
func GetProfile(c *gin.Context) {
	userID, _ := c.Get("user_id")

	var user models.User
	if err := config.DB.Preload("Branch").First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User tidak ditemukan"})
		return
	}

	userDTO := models.UserDTO{
		ID:         user.ID,
		Username:   user.Username,
		Email:      user.Email,
		Role:       user.Role,
		BranchID:   user.BranchID,
		Branch:     user.Branch,
		Avatar:     user.Avatar,
		IsVerified: user.IsVerified,
	}

	c.JSON(http.StatusOK, gin.H{"data": userDTO})
}

// UpdateMyProfile allows any authenticated user to update their own username and profile photo (avatar)
func UpdateMyProfile(c *gin.Context) {
	userID, _ := c.Get("user_id")

	var user models.User
	if err := config.DB.Preload("Branch").First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User tidak ditemukan"})
		return
	}

	var input models.UpdateMyProfileRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format data profil tidak valid"})
		return
	}

	oldUsername := user.Username
	changes := make([]string, 0)

	if strings.TrimSpace(input.Username) != "" && strings.TrimSpace(input.Username) != user.Username {
		newUsername := strings.TrimSpace(input.Username)
		if len(newUsername) < 3 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Username minimal harus 3 karakter."})
			return
		}
		var dupCount int64
		config.DB.Model(&models.User{}).Where("username = ? AND id <> ?", newUsername, user.ID).Count(&dupCount)
		if dupCount > 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Username tersebut sudah digunakan oleh akun lain."})
			return
		}
		user.Username = newUsername
		changes = append(changes, fmt.Sprintf("Username: %s ➔ %s", oldUsername, newUsername))
	}

	if input.RemoveAvatar {
		user.Avatar = ""
		changes = append(changes, "Foto Profil dihapus")
	} else if input.Avatar != "" {
		if len(input.Avatar) > 350000 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Ukuran gambar foto profil terlalu besar. Pilih gambar yang lebih kecil."})
			return
		}
		user.Avatar = input.Avatar
		changes = append(changes, "Foto Profil diperbarui")
	}

	if err := config.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memperbarui profil Anda"})
		return
	}

	// Re-issue JWT token so updated username stays in sync with JWT claims
	token, err := utils.GenerateToken(user.ID, user.Username, user.Role, user.BranchID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Profil tersimpan, namun gagal memperbarui sesi token"})
		return
	}

	if len(changes) > 0 {
		config.RecordAuditLog(&user.ID, user.Username, "UPDATE_PROFIL", strings.Join(changes, " | "), c.ClientIP())
	}

	userDTO := models.UserDTO{
		ID:         user.ID,
		Username:   user.Username,
		Email:      user.Email,
		Role:       user.Role,
		BranchID:   user.BranchID,
		Branch:     user.Branch,
		Avatar:     user.Avatar,
		IsVerified: user.IsVerified,
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Profil berhasil diperbarui!",
		"data": models.LoginResponse{
			Token: token,
			User:  userDTO,
		},
	})
}

// RequestPasswordReset sends a 6-digit OTP to the user's registered email for password reset
func RequestPasswordReset(c *gin.Context) {
	var input models.RequestPasswordResetRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Email atau username wajib diisi"})
		return
	}

	target := strings.TrimSpace(input.Email)
	if target == "" {
		target = strings.TrimSpace(input.Identifier)
	}
	if target == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Masukkan email atau username akun Anda"})
		return
	}

	var user models.User
	if err := config.DB.Where("LOWER(email) = ? OR username = ?", strings.ToLower(target), target).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Akun dengan email atau username tersebut tidak ditemukan."})
		return
	}

	if strings.TrimSpace(user.Email) == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Akun ini belum memiliki alamat email terdaftar."})
		return
	}

	otpCode := generateSecureOTP()
	expiresAt := time.Now().Add(15 * time.Minute)
	user.VerificationOTP = otpCode
	user.OTPExpiresAt = &expiresAt

	if err := config.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal membuat permintaan reset password"})
		return
	}

	go func(toEmail, username, otp string) {
		_ = utils.SendResetPasswordEmail(toEmail, username, otp)
	}(user.Email, user.Username, otpCode)

	config.RecordAuditLog(&user.ID, user.Username, "REQUEST_RESET_PASSWORD", fmt.Sprintf("Mengajukan permintaan reset password via OTP ke %s", user.Email), c.ClientIP())

	c.JSON(http.StatusOK, gin.H{
		"message": fmt.Sprintf("Kode OTP Reset Password telah dikirim ke email %s (berlaku 15 menit).", user.Email),
		"data": gin.H{
			"email": user.Email,
		},
	})
}

// ConfirmPasswordReset verifies OTP and sets a new password
func ConfirmPasswordReset(c *gin.Context) {
	var input models.ConfirmPasswordResetRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Kode OTP dan Password baru (min 6 karakter) wajib diisi"})
		return
	}

	target := strings.TrimSpace(input.Email)
	if target == "" {
		target = strings.TrimSpace(input.Identifier)
	}
	inputOTP := strings.TrimSpace(input.OTP)

	var user models.User
	if err := config.DB.Where("LOWER(email) = ? OR username = ?", strings.ToLower(target), target).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Akun tidak ditemukan"})
		return
	}

	if user.VerificationOTP == "" || user.VerificationOTP != inputOTP {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Kode OTP salah atau tidak valid."})
		return
	}

	if user.OTPExpiresAt != nil && time.Now().After(*user.OTPExpiresAt) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Kode OTP sudah kadaluwarsa (lebih dari 15 menit). Silakan ajukan permintaan reset baru."})
		return
	}

	hashed, err := utils.HashPassword(input.NewPassword)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengenkripsi password baru"})
		return
	}

	user.PasswordHash = hashed
	user.VerificationOTP = ""
	user.OTPExpiresAt = nil
	if !user.IsVerified {
		user.IsVerified = true
	}

	if err := config.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menyimpan password baru"})
		return
	}

	config.RecordAuditLog(&user.ID, user.Username, "RESET_PASSWORD", "Berhasil memperbarui password melalui verifikasi OTP Email", c.ClientIP())

	c.JSON(http.StatusOK, gin.H{
		"message": "Password berhasil diperbarui! Anda sekarang dapat masuk menggunakan password baru.",
	})
}

func isViewerSuperUser(c *gin.Context) bool {
	roleVal, _ := c.Get("user_role")
	userRole, _ := roleVal.(string)
	unameVal, _ := c.Get("username")
	uname, _ := unameVal.(string)
	return userRole == "Super User" || uname == "admin"
}

func maskEmailAddress(email string) string {
	email = strings.TrimSpace(email)
	parts := strings.SplitN(email, "@", 2)
	if len(parts) != 2 || parts[0] == "" {
		return ""
	}
	local := parts[0]
	domain := parts[1]
	if len(local) <= 2 {
		return local[:1] + "***@" + domain
	}
	return local[:2] + "***@" + domain
}

// BuildUserDirectoryDTO maps a User model into a safe profile/directory DTO.
func BuildUserDirectoryDTO(u models.User, includeFullEmail bool) models.UserDirectoryDTO {
	email := u.Email
	if !includeFullEmail {
		email = maskEmailAddress(u.Email)
	}
	return models.UserDirectoryDTO{
		ID:         u.ID,
		Username:   u.Username,
		Email:      email,
		Role:       u.Role,
		BranchID:   u.BranchID,
		Branch:     u.Branch,
		Avatar:     u.Avatar,
		IsVerified: u.IsVerified,
		CreatedAt:  u.CreatedAt,
	}
}

// GetUserDirectory returns a read-only directory of all SAMBA users for any authenticated user.
func GetUserDirectory(c *gin.Context) {
	var users []models.User
	if err := config.DB.Preload("Branch").Order("id ASC").Find(&users).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil daftar pengguna"})
		return
	}

	includeFullEmail := isViewerSuperUser(c)
	dirDTOs := make([]models.UserDirectoryDTO, len(users))
	for i, u := range users {
		dirDTOs[i] = BuildUserDirectoryDTO(u, includeFullEmail)
	}

	c.JSON(http.StatusOK, gin.H{"data": dirDTOs})
}

// GetUsers returns list of users for User Management UI (Super User only)
func GetUsers(c *gin.Context) {
	var users []models.User
	if err := config.DB.Preload("Branch").Order("id ASC").Find(&users).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil daftar pengguna"})
		return
	}

	userDTOs := make([]models.UserDTO, len(users))
	for i, u := range users {
		userDTOs[i] = models.UserDTO{
			ID:         u.ID,
			Username:   u.Username,
			Email:      u.Email,
			Role:       u.Role,
			BranchID:   u.BranchID,
			Branch:     u.Branch,
			Avatar:     u.Avatar,
			IsVerified: u.IsVerified,
			CreatedAt:  u.CreatedAt,
		}
	}

	c.JSON(http.StatusOK, gin.H{"data": userDTOs})
}

// CreateUser creates a new user account with Super Admin defined role & sends email invitation
func CreateUser(c *gin.Context) {
	var input models.CreateUserRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	input.Username = strings.TrimSpace(input.Username)
	input.Email = strings.TrimSpace(strings.ToLower(input.Email))

	hashedPassword, err := utils.HashPassword(input.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memproses enkripsi password"})
		return
	}

	user := models.User{
		Username:     input.Username,
		Email:        input.Email,
		PasswordHash: hashedPassword,
		Role:         input.Role,
		BranchID:     input.BranchID,
		IsVerified:   true, // Admin created accounts are verified immediately
	}

	if err := config.DB.Create(&user).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Gagal membuat user. Pastikan username dan email belum terdaftar."})
		return
	}

	config.DB.Preload("Branch").First(&user, user.ID)

	branchName := "Semua Cabang (Nasional)"
	if user.Branch != nil {
		branchName = fmt.Sprintf("%s (%s)", user.Branch.Name, user.Branch.Code)
	}

	// Dispatch official invitation email to user
	go func(toEmail, username, pass, role, branch string) {
		_ = utils.SendInvitationEmail(toEmail, username, pass, role, branch)
	}(user.Email, user.Username, input.Password, user.Role, branchName)

	userDTO := models.UserDTO{
		ID:         user.ID,
		Username:   user.Username,
		Email:      user.Email,
		Role:       user.Role,
		BranchID:   user.BranchID,
		Branch:     user.Branch,
		Avatar:     user.Avatar,
		IsVerified: user.IsVerified,
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": fmt.Sprintf("User %s berhasil dibuat dan email kredensial resmi telah dikirim ke %s.", user.Username, user.Email),
		"data":    userDTO,
	})
}

// UpdateUser updates an existing user profile/role/branch (Super Admin only)
func UpdateUser(c *gin.Context) {
	id := c.Param("id")
	var user models.User
	if err := config.DB.First(&user, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User tidak ditemukan"})
		return
	}

	var input models.UpdateUserRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if input.Email != "" {
		user.Email = strings.TrimSpace(strings.ToLower(input.Email))
	}
	if input.Role != "" {
		// Prevent demoting primary creator or Super User account
		if (user.Role == "Super User" || user.Username == "admin") && input.Role != "Super User" {
			// Retain Super User status
			user.Role = "Super User"
		} else {
			user.Role = input.Role
		}
	}
	user.BranchID = input.BranchID

	if input.Password != "" {
		hashed, err := utils.HashPassword(input.Password)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal meng-enkripsi password baru"})
			return
		}
		user.PasswordHash = hashed
	}

	if err := config.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memperbarui data user"})
		return
	}

	config.DB.Preload("Branch").First(&user, user.ID)

	userDTO := models.UserDTO{
		ID:         user.ID,
		Username:   user.Username,
		Email:      user.Email,
		Role:       user.Role,
		BranchID:   user.BranchID,
		Branch:     user.Branch,
		Avatar:     user.Avatar,
		IsVerified: user.IsVerified,
	}

	c.JSON(http.StatusOK, gin.H{"message": "User berhasil diperbarui", "data": userDTO})
}

// DeleteUser deletes a user account (Super User only, protects creator)
func DeleteUser(c *gin.Context) {
	id := c.Param("id")

	var targetUser models.User
	if err := config.DB.First(&targetUser, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User tidak ditemukan"})
		return
	}

	// Protect Super User / creator account from being deleted
	if targetUser.Role == "Super User" || targetUser.Username == "admin" {
		c.JSON(http.StatusForbidden, gin.H{"error": "Akun Super User (Pembuat Sistem) dilindungi dan tidak dapat dihapus!"})
		return
	}

	if err := config.DB.Delete(&targetUser).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menghapus user"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "User berhasil dihapus"})
}
