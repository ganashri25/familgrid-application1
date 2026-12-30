package com.familygrid

import com.familygrid.config.DatabaseConfig
import com.familygrid.controllers.FamilyGridController
import com.familygrid.exceptions.ApiException
import com.familygrid.models.ErrorResponse
import com.familygrid.repositories.FamilyGridRepository
import com.familygrid.repositories.PostgresFamilyGridRepository
import com.familygrid.routes.apiRoutes
import com.familygrid.services.FamilyGridService
import io.ktor.http.*
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.application.*
import io.ktor.server.engine.*
import io.ktor.server.netty.*
import io.ktor.server.plugins.BadRequestException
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

fun Application.module(
    repository: FamilyGridRepository = PostgresFamilyGridRepository(),
    initDatabase: Boolean = true
) {
    if (initDatabase) {
        DatabaseConfig.init()
        monitor.subscribe(ApplicationStopped) {
            DatabaseConfig.close()
        }
    }

    val service = FamilyGridService(repository)
    val controller = FamilyGridController(service)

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
        exception<ApiException> { call, cause ->
            call.respond(cause.status, ErrorResponse(cause.message))
        }

        exception<BadRequestException> { call, _ ->
            call.respond(HttpStatusCode.BadRequest, ErrorResponse("Invalid JSON request body."))
        }

        exception<SQLException> { call, cause ->
            val (status, message) = when (cause.sqlState) {
                "23505" -> HttpStatusCode.Conflict to "Record already exists (unique constraint violation)."
                "23503" -> HttpStatusCode.BadRequest to "Referenced record does not exist."
                "23514", "22P02" -> HttpStatusCode.BadRequest to "Invalid field value."
                else -> HttpStatusCode.InternalServerError to "Database error occurred."
            }
            appLogger.warn("Database SQLSTATE={} handled", cause.sqlState)
            call.respond(status, ErrorResponse(message))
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
        apiRoutes(controller)
    }
}
