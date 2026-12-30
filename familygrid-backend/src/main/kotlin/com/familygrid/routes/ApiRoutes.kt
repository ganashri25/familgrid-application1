package com.familygrid.routes

import com.familygrid.config.DatabaseConfig
import com.familygrid.models.*
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import java.sql.Statement
import java.time.Instant

private val fallbackMembers = listOf(
    FamilyMember(1, "Alex Rivera", "Parent", "alex@familygrid.local"),
    FamilyMember(2, "Sam Rivera", "Parent", "sam@familygrid.local"),
    FamilyMember(3, "Maya Rivera", "Child", "maya@familygrid.local")
)

private val fallbackEvents = listOf(
    FamilyEvent(1, "Sunday Family Dinner", "2026-12-31T18:30:00Z", "Home", "Bring dessert and board games.")
)

fun Route.apiRoutes() {
    route("/api") {
        get("/health") {
            val dbConnected = DatabaseConfig.isHealthy()
            call.respond(
                HealthResponse(
                    status = "ok",
                    service = "familygrid-backend",
                    database = if (dbConnected) "connected" else "disconnected",
                    message = if (dbConnected) {
                        "Backend and PostgreSQL are connected."
                    } else {
                        "Backend is running. PostgreSQL is not reachable yet (using starter fallback data)."
                    },
                    timestamp = Instant.now().toString()
                )
            )
        }

        get("/members") {
            val conn = DatabaseConfig.getConnection()
            if (conn == null) {
                call.respond(MembersResponse(source = "fallback", members = fallbackMembers))
                return@get
            }

            conn.use { connection ->
                val members = mutableListOf<FamilyMember>()
                connection.prepareStatement(
                    "SELECT id, full_name, role, email FROM family_members ORDER BY id"
                ).use { stmt ->
                    stmt.executeQuery().use { rs ->
                        while (rs.next()) {
                            members.add(
                                FamilyMember(
                                    id = rs.getInt("id"),
                                    fullName = rs.getString("full_name"),
                                    role = rs.getString("role"),
                                    email = rs.getString("email")
                                )
                            )
                        }
                    }
                }
                call.respond(MembersResponse(source = "postgres", members = members))
            }
        }

        post("/members") {
            val req = call.receive<CreateMemberRequest>()
            if (req.fullName.isBlank()) {
                call.respond(HttpStatusCode.BadRequest, ErrorResponse("fullName is required"))
                return@post
            }

            val conn = DatabaseConfig.getConnection()
            if (conn == null) {
                call.respond(
                    HttpStatusCode.ServiceUnavailable,
                    ErrorResponse("PostgreSQL is not connected. Start familygrid-db first.")
                )
                return@post
            }

            conn.use { connection ->
                connection.prepareStatement(
                    "INSERT INTO family_members (full_name, role, email) VALUES (?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS
                ).use { stmt ->
                    stmt.setString(1, req.fullName.trim())
                    stmt.setString(2, req.role.trim().ifBlank { "Member" })
                    stmt.setString(3, req.email?.trim()?.ifBlank { null })
                    stmt.executeUpdate()
                    val keys = stmt.generatedKeys
                    val newId = if (keys.next()) keys.getInt(1) else 0
                    call.respond(
                        HttpStatusCode.Created,
                        FamilyMember(
                            id = newId,
                            fullName = req.fullName.trim(),
                            role = req.role.trim().ifBlank { "Member" },
                            email = req.email?.trim()?.ifBlank { null }
                        )
                    )
                }
            }
        }

        get("/events") {
            val conn = DatabaseConfig.getConnection()
            if (conn == null) {
                call.respond(EventsResponse(source = "fallback", events = fallbackEvents))
                return@get
            }

            conn.use { connection ->
                val events = mutableListOf<FamilyEvent>()
                connection.prepareStatement(
                    "SELECT id, title, event_date, location, notes FROM family_events ORDER BY event_date"
                ).use { stmt ->
                    stmt.executeQuery().use { rs ->
                        while (rs.next()) {
                            events.add(
                                FamilyEvent(
                                    id = rs.getInt("id"),
                                    title = rs.getString("title"),
                                    eventDate = rs.getTimestamp("event_date").toInstant().toString(),
                                    location = rs.getString("location"),
                                    notes = rs.getString("notes")
                                )
                            )
                        }
                    }
                }
                call.respond(EventsResponse(source = "postgres", events = events))
            }
        }
    }
}
