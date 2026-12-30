package com.familygrid

import com.familygrid.models.UserSummary
import com.familygrid.repositories.AuthRepository
import com.familygrid.repositories.AuthUserRecord
import com.familygrid.repositories.FamilyGridRepository
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.testing.*
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.time.Instant
import java.time.LocalDate
import java.util.UUID
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

private class InMemoryAuthRepository : AuthRepository {
    private val usersByEmail = mutableMapOf<String, AuthUserRecord>()
    private val usersById = mutableMapOf<UUID, AuthUserRecord>()
    private data class ResetEntry(val userId: UUID, val expiresAt: Instant, var used: Boolean = false)
    private val resetTokens = mutableMapOf<String, ResetEntry>()
    private val revoked = mutableSetOf<String>()

    override fun findUserByEmail(email: String) = usersByEmail[email.lowercase()]
    override fun findUserById(id: UUID) = usersById[id]?.summary

    override fun createUser(email: String, fullName: String, passwordHash: String): UserSummary {
        val now = Instant.now().toString()
        val id = UUID.randomUUID()
        val summary = UserSummary(id.toString(), email.lowercase(), fullName, true, now, now)
        val record = AuthUserRecord(summary, passwordHash)
        usersByEmail[email.lowercase()] = record
        usersById[id] = record
        return summary
    }

    override fun updatePasswordHash(userId: UUID, passwordHash: String) {
        val existing = usersById[userId] ?: return
        val updated = existing.copy(passwordHash = passwordHash)
        usersById[userId] = updated
        usersByEmail[existing.summary.email.lowercase()] = updated
    }

    override fun storeResetToken(userId: UUID, tokenHash: String, expiresAt: Instant) {
        resetTokens.values.filter { it.userId == userId && !it.used }.forEach { it.used = true }
        resetTokens[tokenHash] = ResetEntry(userId, expiresAt)
    }

    override fun consumeResetToken(tokenHash: String): UUID? {
        val entry = resetTokens[tokenHash] ?: return null
        if (entry.used || entry.expiresAt.isBefore(Instant.now())) return null
        entry.used = true
        return entry.userId
    }

    override fun resetPasswordWithToken(tokenHash: String, passwordHash: String): Boolean {
        val userId = consumeResetToken(tokenHash) ?: return false
        val existing = usersById[userId] ?: return false
        if (!existing.summary.isActive) return false
        updatePasswordHash(userId, passwordHash)
        resetTokens.values.filter { it.userId == userId && !it.used }.forEach { it.used = true }
        return true
    }

    override fun revokeToken(jti: String, expiresAt: Instant) {
        revoked.add(jti)
    }

    override fun isTokenRevoked(jti: String) = jti in revoked
}

private class StubFamilyGridRepository : FamilyGridRepository {
    override fun isDatabaseHealthy() = true
    override fun sslMode() = "require"
    override fun listUsers() = emptyList<com.familygrid.models.UserSummary>()
    override fun createUser(email: String, fullName: String, passwordHash: String) = error("unused")
    override fun listMembers() = emptyList<com.familygrid.models.FamilyMember>()
    override fun getMember(id: UUID) = null
    override fun createMember(req: com.familygrid.models.CreateMemberRequest, userId: UUID, birthDate: LocalDate?) = error("unused")
    override fun updateMember(id: UUID, req: com.familygrid.models.UpdateMemberRequest, birthDate: LocalDate?) = null
    override fun deleteMember(id: UUID) = false
    override fun listMeasurements(memberId: UUID?) = emptyList<com.familygrid.models.Measurement>()
    override fun createMeasurement(req: com.familygrid.models.CreateMeasurementRequest, memberId: UUID) = error("unused")
    override fun updateMeasurement(id: UUID, req: com.familygrid.models.UpdateMeasurementRequest): com.familygrid.models.Measurement? = null
    override fun deleteMeasurement(id: UUID) = false
    override fun listBrands() = emptyList<com.familygrid.models.Brand>()
    override fun createBrand(req: com.familygrid.models.CreateBrandRequest) = error("unused")
    override fun updateBrand(id: UUID, req: com.familygrid.models.UpdateBrandRequest): com.familygrid.models.Brand? = null
    override fun deleteBrand(id: UUID) = false
    override fun listSizes(memberId: UUID?) = emptyList<com.familygrid.models.SavedSize>()
    override fun createSize(req: com.familygrid.models.CreateSizeRequest, memberId: UUID, brandId: UUID) = error("unused")
    override fun updateSize(id: UUID, req: com.familygrid.models.UpdateSizeRequest, brandId: UUID): com.familygrid.models.SavedSize? = null
    override fun deleteSize(id: UUID) = false
    override fun listPurchases(memberId: UUID?) = emptyList<com.familygrid.models.Purchase>()
    override fun createPurchase(req: com.familygrid.models.CreatePurchaseRequest, memberId: UUID, brandId: UUID?, purchasedAt: LocalDate?) = error("unused")
    override fun updatePurchase(id: UUID, req: com.familygrid.models.UpdatePurchaseRequest, brandId: UUID?, purchasedAt: LocalDate?): com.familygrid.models.Purchase? = null
    override fun deletePurchase(id: UUID) = false
    override fun listNotes(memberId: UUID?) = emptyList<com.familygrid.models.NoteItem>()
    override fun createNote(req: com.familygrid.models.CreateNoteRequest, userId: UUID, memberId: UUID?, brandId: UUID?, purchaseId: UUID?) = error("unused")
    override fun updateNote(id: UUID, req: com.familygrid.models.UpdateNoteRequest, memberId: UUID?, brandId: UUID?, purchaseId: UUID?): com.familygrid.models.NoteItem? = null
    override fun deleteNote(id: UUID) = false
    override fun search(query: String, type: String) = com.familygrid.models.SearchResponse(query, type)
}

class AuthFlowTest {

    @Test
    fun forgotPasswordReturnsSafeGenericMessageForUnknownEmail() = testApplication {
        application { module(StubFamilyGridRepository(), InMemoryAuthRepository(), initDatabase = false) }
        val response = client.post("/api/auth/forgot-password") {
            contentType(ContentType.Application.Json)
            setBody("""{"email":"nobody@familygrid.local"}""")
        }
        assertEquals(HttpStatusCode.OK, response.status)
        assertTrue(response.bodyAsText().contains("If an account exists"))
    }

    @Test
    fun forgotPasswordRejectsInvalidEmail() = testApplication {
        application { module(StubFamilyGridRepository(), InMemoryAuthRepository(), initDatabase = false) }
        val response = client.post("/api/auth/forgot-password") {
            contentType(ContentType.Application.Json)
            setBody("""{"email":"bad-email"}""")
        }
        assertEquals(HttpStatusCode.BadRequest, response.status)
    }

    @Test
    fun resetPasswordRejectsInvalidToken() = testApplication {
        application { module(StubFamilyGridRepository(), InMemoryAuthRepository(), initDatabase = false) }
        val response = client.post("/api/auth/reset-password") {
            contentType(ContentType.Application.Json)
            setBody("""{"token":"0123456789abcdef0123456789abcdef","newPassword":"NewPassword123"}""")
        }
        assertEquals(HttpStatusCode.BadRequest, response.status)
        assertTrue(response.bodyAsText().contains("invalid or expired"))
    }

    @Test
    fun resetPasswordRejectsWeakPassword() = testApplication {
        application { module(StubFamilyGridRepository(), InMemoryAuthRepository(), initDatabase = false) }
        val response = client.post("/api/auth/reset-password") {
            contentType(ContentType.Application.Json)
            setBody("""{"token":"0123456789abcdef0123456789abcdef","newPassword":"short"}""")
        }
        assertEquals(HttpStatusCode.BadRequest, response.status)
    }

    @Test
    fun signupLoginAndLogoutRevokesToken() = testApplication {
        application { module(StubFamilyGridRepository(), InMemoryAuthRepository(), initDatabase = false) }
        val signupRes = client.post("/api/auth/signup") {
            contentType(ContentType.Application.Json)
            setBody("""{"fullName":"Alex Rivera","email":"alex@familygrid.local","password":"Password123"}""")
        }
        assertEquals(HttpStatusCode.Created, signupRes.status)
        val token = Json.parseToJsonElement(signupRes.bodyAsText()).jsonObject["token"]!!.jsonPrimitive.content

        val meBefore = client.get("/api/auth/me") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, meBefore.status)

        val logoutRes = client.post("/api/auth/logout") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, logoutRes.status)

        val meAfter = client.get("/api/auth/me") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.Unauthorized, meAfter.status)
    }

    @Test
    fun fullResetPasswordFlowUpdatesPasswordAndPreventsReuse() = testApplication {
        val authRepo = InMemoryAuthRepository()
        application { module(StubFamilyGridRepository(), authRepo, initDatabase = false) }

        val signupRes = client.post("/api/auth/signup") {
            contentType(ContentType.Application.Json)
            setBody("""{"fullName":"Sam Rivera","email":"sam@familygrid.local","password":"OldPassword1"}""")
        }
        assertEquals(HttpStatusCode.Created, signupRes.status)
        val userId = UUID.fromString(
            Json.parseToJsonElement(signupRes.bodyAsText()).jsonObject["user"]!!.jsonObject["id"]!!.jsonPrimitive.content
        )

        // Store a known raw token hash directly (simulating email link delivery)
        val rawToken = "abcdefghijklmnopqrstuvwxyz123456"
        val tokenHash = com.familygrid.security.AuthConfig.sha256Hex(rawToken)
        authRepo.storeResetToken(userId, tokenHash, Instant.now().plusSeconds(1800))

        // Reset password succeeds
        val resetRes = client.post("/api/auth/reset-password") {
            contentType(ContentType.Application.Json)
            setBody("""{"token":"$rawToken","newPassword":"NewPassword2"}""")
        }
        assertEquals(HttpStatusCode.OK, resetRes.status)

        // Reusing the same token must fail
        val reuseRes = client.post("/api/auth/reset-password") {
            contentType(ContentType.Application.Json)
            setBody("""{"token":"$rawToken","newPassword":"AnotherPassword3"}""")
        }
        assertEquals(HttpStatusCode.BadRequest, reuseRes.status)

        // Old password no longer works
        val oldLogin = client.post("/api/auth/login") {
            contentType(ContentType.Application.Json)
            setBody("""{"email":"sam@familygrid.local","password":"OldPassword1"}""")
        }
        assertEquals(HttpStatusCode.Unauthorized, oldLogin.status)

        // New password works
        val newLogin = client.post("/api/auth/login") {
            contentType(ContentType.Application.Json)
            setBody("""{"email":"sam@familygrid.local","password":"NewPassword2"}""")
        }
        assertEquals(HttpStatusCode.OK, newLogin.status)
    }
}
