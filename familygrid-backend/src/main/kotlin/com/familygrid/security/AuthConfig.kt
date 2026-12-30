package com.familygrid.security

import com.auth0.jwt.JWT
import com.auth0.jwt.JWTVerifier
import com.auth0.jwt.algorithms.Algorithm
import org.slf4j.LoggerFactory
import java.security.MessageDigest
import java.security.SecureRandom
import java.time.Instant
import java.util.Base64
import java.util.Date
import java.util.UUID

object AuthConfig {
    private val logger = LoggerFactory.getLogger(AuthConfig::class.java)
    private val secureRandom = SecureRandom()

    val issuer: String = System.getenv("JWT_ISSUER")?.trim()?.ifBlank { null } ?: "familygrid-backend"
    val audience: String = System.getenv("JWT_AUDIENCE")?.trim()?.ifBlank { null } ?: "familygrid-clients"
    val realm: String = "FamilyGrid"
    val expiresMinutes: Long = System.getenv("JWT_EXPIRES_MINUTES")?.toLongOrNull()?.coerceIn(5, 10_080) ?: 60L
    val devReturnResetToken: Boolean = System.getenv("AUTH_DEV_RETURN_RESET_TOKEN")?.equals("true", ignoreCase = true) == true

    private val secret: String by lazy {
        val envSecret = System.getenv("JWT_SECRET")?.trim()
        if (!envSecret.isNullOrBlank() && envSecret.length >= 32) {
            envSecret
        } else {
            logger.warn("JWT_SECRET is missing or shorter than 32 chars. Generating an ephemeral secret for this process. Set JWT_SECRET in production!")
            val bytes = ByteArray(48)
            secureRandom.nextBytes(bytes)
            Base64.getUrlEncoder().withoutPadding().encodeToString(bytes)
        }
    }

    val algorithm: Algorithm by lazy { Algorithm.HMAC256(secret) }

    val verifier: JWTVerifier by lazy {
        JWT.require(algorithm)
            .withIssuer(issuer)
            .withAudience(audience)
            .build()
    }

    data class IssuedToken(
        val token: String,
        val jti: String,
        val expiresAt: Instant
    )

    fun issueToken(userId: String, email: String): IssuedToken {
        val jti = UUID.randomUUID().toString()
        val now = Instant.now()
        val expiresAt = now.plusSeconds(expiresMinutes * 60L)
        val token = JWT.create()
            .withIssuer(issuer)
            .withAudience(audience)
            .withJWTId(jti)
            .withSubject(userId)
            .withClaim("email", email)
            .withIssuedAt(Date.from(now))
            .withExpiresAt(Date.from(expiresAt))
            .sign(algorithm)
        return IssuedToken(token, jti, expiresAt)
    }

    fun generateResetToken(): String {
        val bytes = ByteArray(32)
        secureRandom.nextBytes(bytes)
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes)
    }

    fun sha256Hex(raw: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(raw.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }
}
