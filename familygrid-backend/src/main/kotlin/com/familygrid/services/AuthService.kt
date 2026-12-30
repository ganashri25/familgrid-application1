package com.familygrid.services

import com.familygrid.exceptions.ApiException
import com.familygrid.exceptions.ConflictException
import com.familygrid.exceptions.NotFoundException
import com.familygrid.exceptions.ValidationException
import com.familygrid.models.*
import com.familygrid.repositories.AuthRepository
import com.familygrid.security.AuthConfig
import com.familygrid.security.PasswordHasher
import com.familygrid.validation.Validators
import io.ktor.http.*
import java.time.Instant
import java.util.UUID

class AuthService(private val repo: AuthRepository) {

    fun signup(req: SignupRequest): AuthResponse {
        val fullName = Validators.requireNonBlank(req.fullName, "fullName", minLen = 2, maxLen = 120)
        val email = Validators.requireEmail(req.email)
        validatePasswordStrength(req.password)

        if (repo.findUserByEmail(email) != null) {
            throw ConflictException("An account with this email already exists.")
        }

        val hash = PasswordHasher.hash(req.password)
        val user = repo.createUser(email, fullName, hash)
        val issued = AuthConfig.issueToken(user.id, user.email)
        return AuthResponse(
            message = "Account created successfully.",
            token = issued.token,
            expiresAt = issued.expiresAt.toString(),
            user = user
        )
    }

    fun login(req: LoginRequest): AuthResponse {
        val email = Validators.requireEmail(req.email)
        if (req.password.isEmpty()) {
            throw ValidationException("password is required.")
        }

        val record = repo.findUserByEmail(email)
            ?: throw ApiException(HttpStatusCode.Unauthorized, "Invalid email or password.")

        if (!record.summary.isActive) {
            throw ApiException(HttpStatusCode.Forbidden, "This account is deactivated.")
        }

        if (!PasswordHasher.verify(req.password, record.passwordHash)) {
            throw ApiException(HttpStatusCode.Unauthorized, "Invalid email or password.")
        }

        val issued = AuthConfig.issueToken(record.summary.id, record.summary.email)
        return AuthResponse(
            message = "Signed in successfully.",
            token = issued.token,
            expiresAt = issued.expiresAt.toString(),
            user = record.summary
        )
    }

    fun logout(jti: String, expiresAt: Instant): MessageResponse {
        repo.revokeToken(jti, expiresAt)
        return MessageResponse("Signed out successfully. Token revoked.")
    }

    fun me(userId: String): UserSummary {
        val uuid = try {
            UUID.fromString(userId)
        } catch (_: IllegalArgumentException) {
            throw ApiException(HttpStatusCode.Unauthorized, "Invalid session token.")
        }
        return repo.findUserById(uuid) ?: throw NotFoundException("User not found.")
    }

    fun forgotPassword(req: ForgotPasswordRequest): MessageResponse {
        val email = Validators.requireEmail(req.email)
        val record = repo.findUserByEmail(email)
        var devToken: String? = null

        if (record != null && record.summary.isActive) {
            val rawToken = AuthConfig.generateResetToken()
            val tokenHash = AuthConfig.sha256Hex(rawToken)
            val expiresAt = Instant.now().plusSeconds(30 * 60L)
            repo.storeResetToken(UUID.fromString(record.summary.id), tokenHash, expiresAt)
            if (AuthConfig.devReturnResetToken) {
                devToken = rawToken
            }
        }

        // Always return the same generic message to prevent email enumeration.
        return MessageResponse(
            message = "If an account exists for that email, a password reset link has been generated (valid for 30 minutes).",
            devResetToken = devToken
        )
    }

    fun resetPassword(req: ResetPasswordRequest): MessageResponse {
        val rawToken = Validators.requireNonBlank(req.token, "token", minLen = 16, maxLen = 256)
        validatePasswordStrength(req.newPassword, "newPassword")

        val tokenHash = AuthConfig.sha256Hex(rawToken)
        val newHash = PasswordHasher.hash(req.newPassword)
        val updated = repo.resetPasswordWithToken(tokenHash, newHash)
        if (!updated) {
            throw ValidationException("Reset token is invalid or expired.")
        }

        return MessageResponse("Password reset successfully. You can now sign in with your new password.")
    }

    fun isTokenRevoked(jti: String): Boolean {
        return try {
            repo.isTokenRevoked(jti)
        } catch (_: Exception) {
            false
        }
    }

    private fun validatePasswordStrength(password: String, field: String = "password") {
        if (password.length < 8) {
            throw ValidationException("$field must be at least 8 characters long.")
        }
        if (password.none { it.isDigit() } || password.none { it.isLetter() }) {
            throw ValidationException("$field must contain both letters and numbers.")
        }
    }
}
