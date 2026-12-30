package com.familygrid.services

import com.familygrid.exceptions.NotFoundException
import com.familygrid.models.*
import com.familygrid.repositories.FamilyGridRepository
import com.familygrid.validation.Validators
import java.time.Instant

class FamilyGridService(private val repo: FamilyGridRepository) {

    private val fallbackMembers = listOf(
        FamilyMember(
            id = "00000000-0000-0000-0000-000000000001",
            userId = "00000000-0000-0000-0000-000000000000",
            fullName = "Alex Rivera",
            relationship = "self",
            email = "alex@familygrid.local"
        ),
        FamilyMember(
            id = "00000000-0000-0000-0000-000000000002",
            userId = "00000000-0000-0000-0000-000000000000",
            fullName = "Sam Rivera",
            relationship = "spouse",
            email = "sam@familygrid.local"
        ),
        FamilyMember(
            id = "00000000-0000-0000-0000-000000000003",
            userId = "00000000-0000-0000-0000-000000000000",
            fullName = "Maya Rivera",
            relationship = "child",
            email = "maya@familygrid.local"
        )
    )

    fun health(): HealthResponse {
        val dbConnected = repo.isDatabaseHealthy()
        return HealthResponse(
            status = "ok",
            service = "familygrid-backend",
            database = if (dbConnected) "connected" else "disconnected",
            sslMode = repo.sslMode(),
            message = if (dbConnected) {
                "Backend and PostgreSQL are securely connected."
            } else {
                "Backend is running. Set DB_URL, DB_USER, DB_PASSWORD to connect PostgreSQL."
            },
            timestamp = Instant.now().toString()
        )
    }

    // Users
    fun listUsers(): List<UserSummary> = repo.listUsers()

    fun createUser(req: CreateUserRequest): UserSummary {
        val email = Validators.requireEmail(req.email)
        val fullName = Validators.requireNonBlank(req.fullName, "fullName", minLen = 2, maxLen = 120)
        val hash = Validators.requireNonBlank(req.passwordHash, "passwordHash", minLen = 8, maxLen = 255)
        return repo.createUser(email, fullName, hash)
    }

    // Family Members
    fun listMembers(): MembersResponse {
        return if (!repo.isDatabaseHealthy()) {
            MembersResponse(source = "fallback", members = fallbackMembers)
        } else {
            MembersResponse(source = "postgres", members = repo.listMembers())
        }
    }

    fun getMember(rawId: String?): FamilyMember {
        val id = Validators.requireUuid(rawId, "id")
        return repo.getMember(id) ?: throw NotFoundException("Family member not found.")
    }

    fun createMember(req: CreateMemberRequest): FamilyMember {
        val userId = Validators.requireUuid(req.userId, "userId")
        val clean = req.copy(
            fullName = Validators.requireNonBlank(req.fullName, "fullName", 1, 120),
            relationship = Validators.requireOneOf(req.relationship, Validators.relationships, "relationship"),
            gender = req.gender?.trim()?.ifBlank { null },
            email = Validators.optionalEmail(req.email)
        )
        val birthDate = Validators.optionalDate(req.birthDate, "birthDate")
        return repo.createMember(clean, userId, birthDate)
    }

    fun updateMember(rawId: String?, req: UpdateMemberRequest): FamilyMember {
        val id = Validators.requireUuid(rawId, "id")
        val clean = req.copy(
            fullName = Validators.requireNonBlank(req.fullName, "fullName", 1, 120),
            relationship = Validators.requireOneOf(req.relationship, Validators.relationships, "relationship"),
            gender = req.gender?.trim()?.ifBlank { null },
            email = Validators.optionalEmail(req.email)
        )
        val birthDate = Validators.optionalDate(req.birthDate, "birthDate")
        return repo.updateMember(id, clean, birthDate) ?: throw NotFoundException("Family member not found.")
    }

    fun deleteMember(rawId: String?): DeleteResponse {
        val id = Validators.requireUuid(rawId, "id")
        if (!repo.deleteMember(id)) throw NotFoundException("Family member not found.")
        return DeleteResponse(deleted = true, id = id.toString())
    }

    // Measurements
    fun listMeasurements(rawMemberId: String?): List<Measurement> =
        repo.listMeasurements(Validators.optionalUuid(rawMemberId, "memberId"))

    fun createMeasurement(req: CreateMeasurementRequest): Measurement {
        val memberId = Validators.requireUuid(req.familyMemberId, "familyMemberId")
        val clean = req.copy(
            category = Validators.requireOneOf(req.category, Validators.measurementCategories, "category"),
            measurementType = Validators.requireNonBlank(req.measurementType, "measurementType", 1, 60),
            value = Validators.requirePositive(req.value, "value"),
            unit = Validators.requireOneOf(req.unit, Validators.units, "unit"),
            source = Validators.requireOneOf(req.source, Validators.measurementSources, "source"),
            notes = req.notes?.trim()?.ifBlank { null }
        )
        return repo.createMeasurement(clean, memberId)
    }

    fun updateMeasurement(rawId: String?, req: UpdateMeasurementRequest): Measurement {
        val id = Validators.requireUuid(rawId, "id")
        val clean = req.copy(
            category = Validators.requireOneOf(req.category, Validators.measurementCategories, "category"),
            measurementType = Validators.requireNonBlank(req.measurementType, "measurementType", 1, 60),
            value = Validators.requirePositive(req.value, "value"),
            unit = Validators.requireOneOf(req.unit, Validators.units, "unit"),
            source = Validators.requireOneOf(req.source, Validators.measurementSources, "source"),
            notes = req.notes?.trim()?.ifBlank { null }
        )
        return repo.updateMeasurement(id, clean) ?: throw NotFoundException("Measurement not found.")
    }

    fun deleteMeasurement(rawId: String?): DeleteResponse {
        val id = Validators.requireUuid(rawId, "id")
        if (!repo.deleteMeasurement(id)) throw NotFoundException("Measurement not found.")
        return DeleteResponse(deleted = true, id = id.toString())
    }

    // Brands
    fun listBrands(): List<Brand> = repo.listBrands()

    fun createBrand(req: CreateBrandRequest): Brand {
        val clean = req.copy(
            name = Validators.requireNonBlank(req.name, "name", 1, 120),
            category = Validators.requireOneOf(req.category, Validators.brandCategories, "category"),
            countryCode = Validators.optionalCountryCode(req.countryCode),
            websiteUrl = req.websiteUrl?.trim()?.ifBlank { null }
        )
        return repo.createBrand(clean)
    }

    fun updateBrand(rawId: String?, req: UpdateBrandRequest): Brand {
        val id = Validators.requireUuid(rawId, "id")
        val clean = req.copy(
            name = Validators.requireNonBlank(req.name, "name", 1, 120),
            category = Validators.requireOneOf(req.category, Validators.brandCategories, "category"),
            countryCode = Validators.optionalCountryCode(req.countryCode),
            websiteUrl = req.websiteUrl?.trim()?.ifBlank { null }
        )
        return repo.updateBrand(id, clean) ?: throw NotFoundException("Brand not found.")
    }

    fun deleteBrand(rawId: String?): DeleteResponse {
        val id = Validators.requireUuid(rawId, "id")
        if (!repo.deleteBrand(id)) throw NotFoundException("Brand not found.")
        return DeleteResponse(deleted = true, id = id.toString())
    }

    // Sizes
    fun listSizes(rawMemberId: String?): List<SavedSize> =
        repo.listSizes(Validators.optionalUuid(rawMemberId, "memberId"))

    fun createSize(req: CreateSizeRequest): SavedSize {
        val memberId = Validators.requireUuid(req.familyMemberId, "familyMemberId")
        val brandId = Validators.requireUuid(req.brandId, "brandId")
        val clean = req.copy(
            category = Validators.requireOneOf(req.category, Validators.sizeCategories, "category"),
            sizeLabel = Validators.requireNonBlank(req.sizeLabel, "sizeLabel", 1, 40),
            fitPreference = Validators.requireOneOf(req.fitPreference, Validators.fitPreferences, "fitPreference"),
            confidence = Validators.requireOneOf(req.confidence, Validators.confidences, "confidence"),
            notes = req.notes?.trim()?.ifBlank { null }
        )
        return repo.createSize(clean, memberId, brandId)
    }

    fun updateSize(rawId: String?, req: UpdateSizeRequest): SavedSize {
        val id = Validators.requireUuid(rawId, "id")
        val brandId = Validators.requireUuid(req.brandId, "brandId")
        val clean = req.copy(
            category = Validators.requireOneOf(req.category, Validators.sizeCategories, "category"),
            sizeLabel = Validators.requireNonBlank(req.sizeLabel, "sizeLabel", 1, 40),
            fitPreference = Validators.requireOneOf(req.fitPreference, Validators.fitPreferences, "fitPreference"),
            confidence = Validators.requireOneOf(req.confidence, Validators.confidences, "confidence"),
            notes = req.notes?.trim()?.ifBlank { null }
        )
        return repo.updateSize(id, clean, brandId) ?: throw NotFoundException("Size record not found.")
    }

    fun deleteSize(rawId: String?): DeleteResponse {
        val id = Validators.requireUuid(rawId, "id")
        if (!repo.deleteSize(id)) throw NotFoundException("Size record not found.")
        return DeleteResponse(deleted = true, id = id.toString())
    }

    // Purchases
    fun listPurchases(rawMemberId: String?): List<Purchase> =
        repo.listPurchases(Validators.optionalUuid(rawMemberId, "memberId"))

    fun createPurchase(req: CreatePurchaseRequest): Purchase {
        val memberId = Validators.requireUuid(req.familyMemberId, "familyMemberId")
        val brandId = Validators.optionalUuid(req.brandId, "brandId")
        val purchasedAt = Validators.optionalDate(req.purchasedAt, "purchasedAt")
        val clean = req.copy(
            itemName = Validators.requireNonBlank(req.itemName, "itemName", 1, 160),
            category = Validators.requireOneOf(req.category, Validators.purchaseCategories, "category"),
            sizeLabel = req.sizeLabel?.trim()?.ifBlank { null },
            price = Validators.optionalNonNegative(req.price, "price"),
            currency = Validators.requireCurrency(req.currency),
            storeName = req.storeName?.trim()?.ifBlank { null },
            fitRating = Validators.optionalFitRating(req.fitRating),
            status = Validators.requireOneOf(req.status, Validators.purchaseStatuses, "status"),
            notes = req.notes?.trim()?.ifBlank { null }
        )
        return repo.createPurchase(clean, memberId, brandId, purchasedAt)
    }

    fun updatePurchase(rawId: String?, req: UpdatePurchaseRequest): Purchase {
        val id = Validators.requireUuid(rawId, "id")
        val brandId = Validators.optionalUuid(req.brandId, "brandId")
        val purchasedAt = Validators.optionalDate(req.purchasedAt, "purchasedAt")
        val clean = req.copy(
            itemName = Validators.requireNonBlank(req.itemName, "itemName", 1, 160),
            category = Validators.requireOneOf(req.category, Validators.purchaseCategories, "category"),
            sizeLabel = req.sizeLabel?.trim()?.ifBlank { null },
            price = Validators.optionalNonNegative(req.price, "price"),
            currency = Validators.requireCurrency(req.currency),
            storeName = req.storeName?.trim()?.ifBlank { null },
            fitRating = Validators.optionalFitRating(req.fitRating),
            status = Validators.requireOneOf(req.status, Validators.purchaseStatuses, "status"),
            notes = req.notes?.trim()?.ifBlank { null }
        )
        return repo.updatePurchase(id, clean, brandId, purchasedAt)
            ?: throw NotFoundException("Purchase not found.")
    }

    fun deletePurchase(rawId: String?): DeleteResponse {
        val id = Validators.requireUuid(rawId, "id")
        if (!repo.deletePurchase(id)) throw NotFoundException("Purchase not found.")
        return DeleteResponse(deleted = true, id = id.toString())
    }

    // Notes
    fun listNotes(rawMemberId: String?): List<NoteItem> =
        repo.listNotes(Validators.optionalUuid(rawMemberId, "memberId"))

    fun createNote(req: CreateNoteRequest): NoteItem {
        val userId = Validators.requireUuid(req.userId, "userId")
        val memberId = Validators.optionalUuid(req.familyMemberId, "familyMemberId")
        val brandId = Validators.optionalUuid(req.brandId, "brandId")
        val purchaseId = Validators.optionalUuid(req.purchaseId, "purchaseId")
        val clean = req.copy(
            title = req.title?.trim()?.ifBlank { null },
            content = Validators.requireNonBlank(req.content, "content", 1, 4000)
        )
        return repo.createNote(clean, userId, memberId, brandId, purchaseId)
    }

    fun updateNote(rawId: String?, req: UpdateNoteRequest): NoteItem {
        val id = Validators.requireUuid(rawId, "id")
        val memberId = Validators.optionalUuid(req.familyMemberId, "familyMemberId")
        val brandId = Validators.optionalUuid(req.brandId, "brandId")
        val purchaseId = Validators.optionalUuid(req.purchaseId, "purchaseId")
        val clean = req.copy(
            title = req.title?.trim()?.ifBlank { null },
            content = Validators.requireNonBlank(req.content, "content", 1, 4000)
        )
        return repo.updateNote(id, clean, memberId, brandId, purchaseId)
            ?: throw NotFoundException("Note not found.")
    }

    fun deleteNote(rawId: String?): DeleteResponse {
        val id = Validators.requireUuid(rawId, "id")
        if (!repo.deleteNote(id)) throw NotFoundException("Note not found.")
        return DeleteResponse(deleted = true, id = id.toString())
    }

    // Search
    fun search(rawQuery: String?, rawType: String?): SearchResponse {
        val allowed = setOf("all", "members", "brands", "sizes", "purchases")
        val type = rawType?.trim()?.lowercase()?.ifBlank { "all" } ?: "all"
        if (type !in allowed) {
            throw com.familygrid.exceptions.ValidationException(
                "type must be one of: ${allowed.sorted().joinToString(", ")}."
            )
        }
        val q = rawQuery?.trim().orEmpty()
        return repo.search(q, type)
    }
}
