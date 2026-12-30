package com.familygrid

import com.familygrid.config.DatabaseConfig
import com.familygrid.models.ErrorResponse
import com.familygrid.routes.apiRoutes
import io.ktor.http.*
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.application.*
import io.ktor.server.engine.*
import io.ktor.server.netty.*
import io.ktor.server.plugins.contentnegotiation.*
import io.ktor.server.plugins.cors.routing.*
import io.ktor.server.plugins.statuspages.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import kotlinx.serialization.json.Json
import org.slf4j.LoggerFactory
import java.sql.SQLException

private val appLogger = LoggerFactory.getLogger("com.familygrid.Application")

fun main() {
    val port = System.getenv("PORT")?.toIntOrNull() ?: 8080
    embeddedServer(Netty, port = port, host = "0.0.0.0") {
        module()
    }.start(wait = true)
}

fun Application.module() {
    DatabaseConfig.init()

    monitor.subscribe(ApplicationStopped) {
        DatabaseConfig.close()
    }

    install(ContentNegotiation) {
        json(
            Json {
                prettyPrint = true
                ignoreUnknownKeys = true
            }
        )
    }

    install(CORS) {
        anyHost()
        allowMethod(HttpMethod.Options)
        allowMethod(HttpMethod.Get)
        allowMethod(HttpMethod.Post)
        allowMethod(HttpMethod.Put)
        allowMethod(HttpMethod.Delete)
        allowHeader(HttpHeaders.ContentType)
        allowHeader(HttpHeaders.Authorization)
    }

    install(StatusPages) {
        exception<SQLException> { call, cause ->
            // Map common PostgreSQL SQLSTATE codes without leaking SQL details
            val status = when (cause.sqlState) {
                "23505" -> HttpStatusCode.Conflict to "Record already exists (unique constraint violation)."
                "23503" -> HttpStatusCode.BadRequest to "Referenced record does not exist."
                "23514", "22P02" -> HttpStatusCode.BadRequest to "Invalid field value."
                else -> HttpStatusCode.InternalServerError to "Database error occurred."
            }
            appLogger.warn("Database SQLSTATE={} handled", cause.sqlState)
            call.respond(status.first, ErrorResponse(status.second))
        }

        exception<Throwable> { call, cause ->
            appLogger.error("Unhandled exception: {}", cause.javaClass.simpleName)
            call.respond(
                HttpStatusCode.InternalServerError,
                ErrorResponse("Unexpected server error.")
            )
        }
    }

    routing {
        get("/") {
            call.respondText("FamilyGrid Kotlin API is running. Try GET /api/health")
        }
        apiRoutes()
    }
}
