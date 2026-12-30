package com.familygrid.config

import com.zaxxer.hikari.HikariConfig
import com.zaxxer.hikari.HikariDataSource
import org.slf4j.LoggerFactory
import java.sql.Connection
import javax.sql.DataSource

object DatabaseConfig {
    private val logger = LoggerFactory.getLogger(DatabaseConfig::class.java)

    // Credentials are read strictly from environment variables (never hardcoded).
    private val dbUrl: String? = System.getenv("DB_URL")?.trim()?.ifBlank { null }
    private val dbUser: String? = System.getenv("DB_USER")?.trim()?.ifBlank { null }
    private val dbPassword: String? = System.getenv("DB_PASSWORD")?.ifBlank { null }
    private val sslMode: String = System.getenv("DB_SSL_MODE")?.trim()?.lowercase() ?: "prefer"
    private val maxPoolSize: Int = System.getenv("DB_POOL_MAX")?.toIntOrNull()?.coerceIn(1, 30) ?: 10
    private val minIdle: Int = System.getenv("DB_POOL_MIN_IDLE")?.toIntOrNull()?.coerceIn(0, maxPoolSize) ?: 2
    private val connectionTimeoutMs: Long =
        System.getenv("DB_CONNECTION_TIMEOUT_MS")?.toLongOrNull()?.coerceIn(1000L, 30_000L) ?: 3000L

    private val allowedSslModes = setOf("disable", "allow", "prefer", "require", "verify-ca", "verify-full")

    @Volatile
    private var dataSource: HikariDataSource? = null

    fun init(): Boolean {
        if (dbUrl == null || dbUser == null || dbPassword == null) {
            logger.warn(
                "Database environment variables (DB_URL, DB_USER, DB_PASSWORD) are not fully set. " +
                    "Running in disconnected fallback mode until configured."
            )
            return false
        }

        if (!dbUrl.startsWith("jdbc:postgresql://")) {
            logger.error("Invalid DB_URL scheme. Expected jdbc:postgresql://")
            return false
        }

        val effectiveSslMode = if (sslMode in allowedSslModes) sslMode else "prefer"

        return try {
            val config = HikariConfig().apply {
                poolName = "FamilyGridPool"
                jdbcUrl = dbUrl
                username = dbUser
                password = dbPassword
                driverClassName = "org.postgresql.Driver"
                maximumPoolSize = maxPoolSize
                minimumIdle = minIdle
                connectionTimeout = connectionTimeoutMs
                idleTimeout = 300_000L
                maxLifetime = 1_800_000L
                leakDetectionThreshold = 10_000L
                initializationFailTimeout = -1
                isAutoCommit = true

                // Security & driver hardening
                addDataSourceProperty("sslmode", effectiveSslMode)
                addDataSourceProperty("prepareThreshold", "3")
                addDataSourceProperty("tcpKeepAlive", "true")
                addDataSourceProperty("ApplicationName", "familygrid-backend")
            }

            dataSource = HikariDataSource(config)
            val healthy = isHealthy()
            if (healthy) {
                logger.info("Connected to PostgreSQL (sslmode={}, poolMax={})", effectiveSslMode, maxPoolSize)
            } else {
                logger.warn("PostgreSQL pool initialized, but database is not reachable yet (sslmode={})", effectiveSslMode)
            }
            healthy
        } catch (ex: Exception) {
            // Never log credentials or full JDBC URLs containing sensitive params
            logger.error("Failed to initialize PostgreSQL pool: {}", ex.javaClass.simpleName)
            dataSource = null
            false
        }
    }

    fun getDataSource(): DataSource? = dataSource

    fun getConnection(): Connection? {
        return try {
            dataSource?.connection
        } catch (_: Exception) {
            null
        }
    }

    fun isHealthy(): Boolean {
        return try {
            getConnection()?.use { conn ->
                conn.isValid(2)
            } ?: false
        } catch (_: Exception) {
            false
        }
    }

    fun sslMode(): String = if (sslMode in allowedSslModes) sslMode else "prefer"

    fun close() {
        try {
            dataSource?.close()
            dataSource = null
            logger.info("PostgreSQL connection pool closed.")
        } catch (ex: Exception) {
            logger.warn("Error closing PostgreSQL pool: {}", ex.javaClass.simpleName)
        }
    }
}
