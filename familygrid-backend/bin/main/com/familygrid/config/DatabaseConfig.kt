package com.familygrid.config

import com.zaxxer.hikari.HikariConfig
import com.zaxxer.hikari.HikariDataSource
import java.sql.Connection
import javax.sql.DataSource

object DatabaseConfig {
    private val dbUrl: String = System.getenv("DB_URL") ?: "jdbc:postgresql://localhost:5432/familygrid"
    private val dbUser: String = System.getenv("DB_USER") ?: "familygrid_user"
    private val dbPassword: String = System.getenv("DB_PASSWORD") ?: "familygrid_pass"

    @Volatile
    private var dataSource: HikariDataSource? = null

    fun init(): Boolean {
        return try {
            val config = HikariConfig().apply {
                jdbcUrl = dbUrl
                username = dbUser
                password = dbPassword
                driverClassName = "org.postgresql.Driver"
                maximumPoolSize = 5
                connectionTimeout = 2000
                initializationFailTimeout = -1
            }
            dataSource = HikariDataSource(config)
            isHealthy()
        } catch (_: Exception) {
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
}
