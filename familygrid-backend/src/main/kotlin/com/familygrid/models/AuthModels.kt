package com.familygrid.models

import kotlinx.serialization.Serializable

@Serializable
data class SignupRequest(
    val fullName: String,
    val email: String,
    val password: String
)

@Serializable
data class LoginRequest(
    val email: String,
    val password: String
)

@Serializable
data class AuthResponse(
    val message: String,
    val token: String,
    val expiresAt: String,
    val user: UserSummary
)

@Serializable
data class MessageResponse(
    val message: String,
    val devResetToken: String? = null
)

@Serializable
data class ForgotPasswordRequest(
    val email: String
)

@Serializable
data class ResetPasswordRequest(
    val token: String,
    val newPassword: String
)
