package com.familygrid.repositories

import com.familygrid.config.DatabaseConfig
import com.familygrid.exceptions.DatabaseUnavailableException
import com.familygrid.models.UserSummary
import java.sql.ResultSet
import java.sql.Timestamp
import java.time.Instant
import java.util.UUID

data class AuthUserRecord(
    val summary: UserSummary,
    val passwordHash: String
)

interface AuthRepository {
    fun findUserByEmail(email: String): AuthUserRecord?
    fun findUserById(id: UUID): UserSummary?
    fun createUser(email: String, fullName: String, passwordHash: String): UserSummary
    fun updatePasswordHash(userId: UUID, passwordHash: String)
    fun storeResetToken(userId: UUID, tokenHash: String, expiresAt: Instant)
    fun consumeResetToken(tokenHash: String): UUID?
    fun resetPasswordWithToken(tokenHash: String, passwordHash: String): Boolean
    fun revokeToken(jti: String, expiresAt: Instant)
    fun isTokenRevoked(jti: String): Boolean
}

class PostgresAuthRepository : AuthRepository {

    private fun <T> withConnection(block: (java.sql.Connection) -> T): T {
        val conn = DatabaseConfig.getConnection() ?: throw DatabaseUnavailableException()
        return conn.use(block)
    }

    override fun findUserByEmail(email: String): AuthUserRecord? = withConnection { c ->
        c.prepareStatement(
            "SELECT id, email, full_name, is_active, password_hash, created_at, updated_at FROM users WHERE LOWER(email) = LOWER(?)"
        ).use { stmt ->
            stmt.setString(1, email)
            stmt.executeQuery().use { rs ->
                if (!rs.next()) return@withConnection null
                AuthUserRecord(rs.toUserSummary(), rs.getString("password_hash"))
            }
        }
    }

    override fun findUserById(id: UUID): UserSummary? = withConnection { c ->
        c.prepareStatement(
            "SELECT id, email, full_name, is_active, created_at, updated_at FROM users WHERE id = ?"
        ).use { stmt ->
            stmt.setObject(1, id)
            stmt.executeQuery().use { rs ->
                if (rs.next()) rs.toUserSummary() else null
            }
        }
    }

    override fun createUser(email: String, fullName: String, passwordHash: String): UserSummary = withConnection { c ->
        c.prepareStatement(
            """
            INSERT INTO users (email, full_name, password_hash)
            VALUES (?, ?, ?)
            RETURNING id, email, full_name, is_active, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            stmt.setString(1, email)
            stmt.setString(2, fullName)
            stmt.setString(3, passwordHash)
            stmt.executeQuery().use { rs ->
                rs.next()
                rs.toUserSummary()
            }
        }
    }

    override fun updatePasswordHash(userId: UUID, passwordHash: String): Unit = withConnection { c ->
        c.prepareStatement("UPDATE users SET password_hash = ? WHERE id = ?").use { stmt ->
            stmt.setString(1, passwordHash)
            stmt.setObject(2, userId)
            stmt.executeUpdate()
        }
    }

    override fun storeResetToken(userId: UUID, tokenHash: String, expiresAt: Instant): Unit = withConnection { c ->
        val previousAutoCommit = c.autoCommit
        c.autoCommit = false
        try {
            // Invalidate any previous unused reset tokens for this user so only the latest works.
            c.prepareStatement(
                "UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL"
            ).use { invalidate ->
                invalidate.setObject(1, userId)
                invalidate.executeUpdate()
            }
            c.prepareStatement(
                "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)"
            ).use { insert ->
                insert.setObject(1, userId)
                insert.setString(2, tokenHash)
                insert.setTimestamp(3, Timestamp.from(expiresAt))
                insert.executeUpdate()
            }
            c.commit()
        } catch (ex: Exception) {
            c.rollback()
            throw ex
        } finally {
            c.autoCommit = previousAutoCommit
        }
    }

    override fun consumeResetToken(tokenHash: String): UUID? = withConnection { c ->
        c.prepareStatement(
            """
            UPDATE password_reset_tokens
            SET used_at = NOW()
            WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()
            RETURNING user_id
            """.trimIndent()
        ).use { stmt ->
            stmt.setString(1, tokenHash)
            stmt.executeQuery().use { rs ->
                if (rs.next()) rs.getObject("user_id", UUID::class.java) else null
            }
        }
    }

    override fun resetPasswordWithToken(tokenHash: String, passwordHash: String): Boolean = withConnection { c ->
        val previousAutoCommit = c.autoCommit
        c.autoCommit = false
        try {
            val userId: UUID? = c.prepareStatement(
                """
                UPDATE password_reset_tokens
                SET used_at = NOW()
                WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()
                RETURNING user_id
                """.trimIndent()
            ).use { stmt ->
                stmt.setString(1, tokenHash)
                stmt.executeQuery().use { rs ->
                    if (rs.next()) rs.getObject("user_id", UUID::class.java) else null
                }
            }

            if (userId == null) {
                c.rollback()
                return@withConnection false
            }

            val updatedRows = c.prepareStatement(
                "UPDATE users SET password_hash = ? WHERE id = ? AND is_active = TRUE"
            ).use { stmt ->
                stmt.setString(1, passwordHash)
                stmt.setObject(2, userId)
                stmt.executeUpdate()
            }

            if (updatedRows == 0) {
                c.rollback()
                return@withConnection false
            }

            // Also invalidate any other unused reset tokens for this user.
            c.prepareStatement(
                "UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL"
            ).use { stmt ->
                stmt.setObject(1, userId)
                stmt.executeUpdate()
            }

            c.commit()
            true
        } catch (ex: Exception) {
            c.rollback()
            throw ex
        } finally {
            c.autoCommit = previousAutoCommit
        }
    }

    override fun revokeToken(jti: String, expiresAt: Instant): Unit = withConnection { c ->
        c.prepareStatement(
            """
            INSERT INTO revoked_tokens (jti, expires_at)
            VALUES (?, ?)
            ON CONFLICT (jti) DO NOTHING
            """.trimIndent()
        ).use { stmt ->
            stmt.setString(1, jti)
            stmt.setTimestamp(2, Timestamp.from(expiresAt))
            stmt.executeUpdate()
        }
    }

    override fun isTokenRevoked(jti: String): Boolean = withConnection { c ->
        c.prepareStatement("SELECT 1 FROM revoked_tokens WHERE jti = ?").use { stmt ->
            stmt.setString(1, jti)
            stmt.executeQuery().use { rs -> rs.next() }
        }
    }

    private fun ResultSet.toUserSummary() = UserSummary(
        id = getObject("id", UUID::class.java).toString(),
        email = getString("email"),
        fullName = getString("full_name"),
        isActive = getBoolean("is_active"),
        createdAt = getTimestamp("created_at").toInstant().toString(),
        updatedAt = getTimestamp("updated_at").toInstant().toString()
    )
}
