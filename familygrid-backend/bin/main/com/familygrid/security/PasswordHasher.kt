package com.familygrid.security

import org.mindrot.jbcrypt.BCrypt

object PasswordHasher {
    private const val COST = 12

    fun hash(plainPassword: String): String =
        BCrypt.hashpw(plainPassword, BCrypt.gensalt(COST))

    fun verify(plainPassword: String, storedHash: String): Boolean {
        return try {
            BCrypt.checkpw(plainPassword, storedHash)
        } catch (_: Exception) {
            false
        }
    }
}
