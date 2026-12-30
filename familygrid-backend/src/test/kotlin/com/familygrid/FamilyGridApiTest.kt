package com.familygrid

import com.familygrid.models.*
import com.familygrid.repositories.FamilyGridRepository
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.testing.*
import java.time.Instant
import java.time.LocalDate
import java.util.UUID
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

private class InMemoryFamilyGridRepository : FamilyGridRepository {
    private val users = mutableListOf<UserSummary>()
    private val members = mutableListOf<FamilyMember>()
    private val measurements = mutableListOf<Measurement>()
    private val brands = mutableListOf<Brand>()
    private val sizes = mutableListOf<SavedSize>()
    private val purchases = mutableListOf<Purchase>()
    private val notes = mutableListOf<NoteItem>()

    override fun isDatabaseHealthy() = true
    override fun sslMode() = "require"

    private fun now() = Instant.now().toString()

    override fun listUsers() = users.toList()
    override fun createUser(email: String, fullName: String, passwordHash: String): UserSummary {
        val u = UserSummary(UUID.randomUUID().toString(), email, fullName, true, now(), now())
        users.add(u)
        return u
    }

    override fun listMembers() = members.toList()
    override fun getMember(id: UUID) = members.find { it.id == id.toString() }
    override fun createMember(req: CreateMemberRequest, userId: UUID, birthDate: LocalDate?): FamilyMember {
        val m = FamilyMember(UUID.randomUUID().toString(), userId.toString(), req.fullName, req.relationship, req.gender, birthDate?.toString(), req.email, now(), now())
        members.add(m)
        return m
    }
    override fun updateMember(id: UUID, req: UpdateMemberRequest, birthDate: LocalDate?): FamilyMember? {
        val idx = members.indexOfFirst { it.id == id.toString() }
        if (idx < 0) return null
        val updated = members[idx].copy(fullName = req.fullName, relationship = req.relationship, gender = req.gender, birthDate = birthDate?.toString(), email = req.email, updatedAt = now())
        members[idx] = updated
        return updated
    }
    override fun deleteMember(id: UUID) = members.removeIf { it.id == id.toString() }

    override fun listMeasurements(memberId: UUID?) = if (memberId == null) measurements.toList() else measurements.filter { it.familyMemberId == memberId.toString() }
    override fun createMeasurement(req: CreateMeasurementRequest, memberId: UUID): Measurement {
        val m = Measurement(UUID.randomUUID().toString(), memberId.toString(), req.category, req.measurementType, req.value, req.unit, now(), req.source, req.notes, now(), now())
        measurements.add(m)
        return m
    }
    override fun updateMeasurement(id: UUID, req: UpdateMeasurementRequest): Measurement? {
        val idx = measurements.indexOfFirst { it.id == id.toString() }
        if (idx < 0) return null
        val updated = measurements[idx].copy(category = req.category, measurementType = req.measurementType, value = req.value, unit = req.unit, source = req.source, notes = req.notes, updatedAt = now())
        measurements[idx] = updated
        return updated
    }
    override fun deleteMeasurement(id: UUID) = measurements.removeIf { it.id == id.toString() }

    override fun listBrands() = brands.toList()
    override fun createBrand(req: CreateBrandRequest): Brand {
        val b = Brand(UUID.randomUUID().toString(), req.name, req.category, req.countryCode, req.websiteUrl, now(), now())
        brands.add(b)
        return b
    }
    override fun updateBrand(id: UUID, req: UpdateBrandRequest): Brand? {
        val idx = brands.indexOfFirst { it.id == id.toString() }
        if (idx < 0) return null
        val updated = brands[idx].copy(name = req.name, category = req.category, countryCode = req.countryCode, websiteUrl = req.websiteUrl, updatedAt = now())
        brands[idx] = updated
        return updated
    }
    override fun deleteBrand(id: UUID) = brands.removeIf { it.id == id.toString() }

    override fun listSizes(memberId: UUID?) = if (memberId == null) sizes.toList() else sizes.filter { it.familyMemberId == memberId.toString() }
    override fun createSize(req: CreateSizeRequest, memberId: UUID, brandId: UUID): SavedSize {
        val s = SavedSize(UUID.randomUUID().toString(), memberId.toString(), brandId.toString(), req.category, req.sizeLabel, req.fitPreference, req.confidence, req.notes, now(), now())
        sizes.add(s)
        return s
    }
    override fun updateSize(id: UUID, req: UpdateSizeRequest, brandId: UUID): SavedSize? {
        val idx = sizes.indexOfFirst { it.id == id.toString() }
        if (idx < 0) return null
        val updated = sizes[idx].copy(brandId = brandId.toString(), category = req.category, sizeLabel = req.sizeLabel, fitPreference = req.fitPreference, confidence = req.confidence, notes = req.notes, updatedAt = now())
        sizes[idx] = updated
        return updated
    }
    override fun deleteSize(id: UUID) = sizes.removeIf { it.id == id.toString() }

    override fun listPurchases(memberId: UUID?) = if (memberId == null) purchases.toList() else purchases.filter { it.familyMemberId == memberId.toString() }
    override fun createPurchase(req: CreatePurchaseRequest, memberId: UUID, brandId: UUID?, purchasedAt: LocalDate?): Purchase {
        val p = Purchase(UUID.randomUUID().toString(), memberId.toString(), brandId?.toString(), req.itemName, req.category, req.sizeLabel, req.price, req.currency, (purchasedAt ?: LocalDate.now()).toString(), req.storeName, req.fitRating, req.status, req.notes, now(), now())
        purchases.add(p)
        return p
    }
    override fun updatePurchase(id: UUID, req: UpdatePurchaseRequest, brandId: UUID?, purchasedAt: LocalDate?): Purchase? {
        val idx = purchases.indexOfFirst { it.id == id.toString() }
        if (idx < 0) return null
        val updated = purchases[idx].copy(brandId = brandId?.toString(), itemName = req.itemName, category = req.category, sizeLabel = req.sizeLabel, price = req.price, currency = req.currency, purchasedAt = purchasedAt?.toString() ?: purchases[idx].purchasedAt, storeName = req.storeName, fitRating = req.fitRating, status = req.status, notes = req.notes, updatedAt = now())
        purchases[idx] = updated
        return updated
    }
    override fun deletePurchase(id: UUID) = purchases.removeIf { it.id == id.toString() }

    override fun listNotes(memberId: UUID?) = if (memberId == null) notes.toList() else notes.filter { it.familyMemberId == memberId.toString() }
    override fun createNote(req: CreateNoteRequest, userId: UUID, memberId: UUID?, brandId: UUID?, purchaseId: UUID?): NoteItem {
        val n = NoteItem(UUID.randomUUID().toString(), userId.toString(), memberId?.toString(), brandId?.toString(), purchaseId?.toString(), req.title, req.content, now(), now())
        notes.add(n)
        return n
    }
    override fun updateNote(id: UUID, req: UpdateNoteRequest, memberId: UUID?, brandId: UUID?, purchaseId: UUID?): NoteItem? {
        val idx = notes.indexOfFirst { it.id == id.toString() }
        if (idx < 0) return null
        val updated = notes[idx].copy(familyMemberId = memberId?.toString(), brandId = brandId?.toString(), purchaseId = purchaseId?.toString(), title = req.title, content = req.content, updatedAt = now())
        notes[idx] = updated
        return updated
    }
    override fun deleteNote(id: UUID) = notes.removeIf { it.id == id.toString() }

    override fun search(query: String, type: String): SearchResponse {
        val q = query.trim().lowercase()
        val includeAll = type == "all"
        return SearchResponse(
            query = query.trim(),
            type = type,
            members = if (includeAll || type == "members") members.filter { q.isEmpty() || it.fullName.lowercase().contains(q) } else emptyList(),
            brands = if (includeAll || type == "brands") brands.filter { q.isEmpty() || it.name.lowercase().contains(q) } else emptyList(),
            sizes = if (includeAll || type == "sizes") sizes.filter { q.isEmpty() || it.sizeLabel.lowercase().contains(q) } else emptyList(),
            purchases = if (includeAll || type == "purchases") purchases.filter { q.isEmpty() || it.itemName.lowercase().contains(q) } else emptyList()
        )
    }
}

class FamilyGridApiTest {

    @Test
    fun healthReturnsConnectedStatus() = testApplication {
        application { module(InMemoryFamilyGridRepository(), initDatabase = false) }
        val response = client.get("/api/health")
        assertEquals(HttpStatusCode.OK, response.status)
        assertTrue(response.bodyAsText().contains("\"database\": \"connected\""))
    }

    @Test
    fun invalidEmailReturns400() = testApplication {
        application { module(InMemoryFamilyGridRepository(), initDatabase = false) }
        val response = client.post("/api/users") {
            contentType(ContentType.Application.Json)
            setBody("""{"email":"not-an-email","fullName":"Alex","passwordHash":"hashedPassword123"}""")
        }
        assertEquals(HttpStatusCode.BadRequest, response.status)
    }

    @Test
    fun createBrandAndList() = testApplication {
        application { module(InMemoryFamilyGridRepository(), initDatabase = false) }
        val create = client.post("/api/brands") {
            contentType(ContentType.Application.Json)
            setBody("""{"name":"Uniqlo","category":"apparel","countryCode":"JP"}""")
        }
        assertEquals(HttpStatusCode.Created, create.status)
        val list = client.get("/api/brands")
        assertEquals(HttpStatusCode.OK, list.status)
        assertTrue(list.bodyAsText().contains("Uniqlo"))
    }

    @Test
    fun missingMemberReturns404() = testApplication {
        application { module(InMemoryFamilyGridRepository(), initDatabase = false) }
        val response = client.get("/api/members/${UUID.randomUUID()}")
        assertEquals(HttpStatusCode.NotFound, response.status)
    }

    @Test
    fun negativeMeasurementReturns400() = testApplication {
        application { module(InMemoryFamilyGridRepository(), initDatabase = false) }
        val response = client.post("/api/measurements") {
            contentType(ContentType.Application.Json)
            setBody("""{"familyMemberId":"${UUID.randomUUID()}","category":"tops","measurementType":"chest","value":-5,"unit":"cm"}""")
        }
        assertEquals(HttpStatusCode.BadRequest, response.status)
    }
}
