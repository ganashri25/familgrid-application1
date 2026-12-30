package com.familygrid.routes

import com.familygrid.config.DatabaseConfig
import com.familygrid.models.*
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import java.math.BigDecimal
import java.sql.Date
import java.sql.Types
import java.time.Instant
import java.util.UUID

private fun parseUuidOrNull(raw: String?): UUID? {
    if (raw.isNullOrBlank()) return null
    return try {
        UUID.fromString(raw.trim())
    } catch (_: IllegalArgumentException) {
        null
    }
}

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

fun Route.apiRoutes() {
    route("/api") {
        // Health check (never exposes credentials)
        get("/health") {
            val dbConnected = DatabaseConfig.isHealthy()
            call.respond(
                HealthResponse(
                    status = "ok",
                    service = "familygrid-backend",
                    database = if (dbConnected) "connected" else "disconnected",
                    sslMode = DatabaseConfig.sslMode(),
                    message = if (dbConnected) {
                        "Backend and PostgreSQL are securely connected."
                    } else {
                        "Backend is running. Set DB_URL, DB_USER, DB_PASSWORD to connect PostgreSQL."
                    },
                    timestamp = Instant.now().toString()
                )
            )
        }

        // 1. Users (read-only summary; password_hash is NEVER selected)
        get("/users") {
            val conn = DatabaseConfig.getConnection()
                ?: return@get call.respond(
                    HttpStatusCode.ServiceUnavailable,
                    ErrorResponse("PostgreSQL is not connected.")
                )

            conn.use { c ->
                val list = mutableListOf<UserSummary>()
                c.prepareStatement(
                    "SELECT id, email, full_name, is_active, created_at, updated_at FROM users ORDER BY created_at"
                ).use { stmt ->
                    stmt.executeQuery().use { rs ->
                        while (rs.next()) {
                            list.add(
                                UserSummary(
                                    id = rs.getObject("id", UUID::class.java).toString(),
                                    email = rs.getString("email"),
                                    fullName = rs.getString("full_name"),
                                    isActive = rs.getBoolean("is_active"),
                                    createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                    updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                                )
                            )
                        }
                    }
                }
                call.respond(list)
            }
        }

        // 2. Family Members
        get("/members") {
            val conn = DatabaseConfig.getConnection()
            if (conn == null) {
                call.respond(MembersResponse(source = "fallback", members = fallbackMembers))
                return@get
            }

            conn.use { c ->
                val members = mutableListOf<FamilyMember>()
                c.prepareStatement(
                    """
                    SELECT id, user_id, full_name, relationship, gender, birth_date, email, created_at, updated_at
                    FROM family_members
                    ORDER BY created_at
                    """.trimIndent()
                ).use { stmt ->
                    stmt.executeQuery().use { rs ->
                        while (rs.next()) {
                            members.add(
                                FamilyMember(
                                    id = rs.getObject("id", UUID::class.java).toString(),
                                    userId = rs.getObject("user_id", UUID::class.java).toString(),
                                    fullName = rs.getString("full_name"),
                                    relationship = rs.getString("relationship"),
                                    gender = rs.getString("gender"),
                                    birthDate = rs.getDate("birth_date")?.toString(),
                                    email = rs.getString("email"),
                                    createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                    updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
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
            val userUuid = parseUuidOrNull(req.userId)
                ?: return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("Valid userId UUID is required"))
            if (req.fullName.isBlank()) {
                return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("fullName is required"))
            }

            val conn = DatabaseConfig.getConnection()
                ?: return@post call.respond(
                    HttpStatusCode.ServiceUnavailable,
                    ErrorResponse("PostgreSQL is not connected.")
                )

            conn.use { c ->
                c.prepareStatement(
                    """
                    INSERT INTO family_members (user_id, full_name, relationship, gender, birth_date, email)
                    VALUES (?, ?, ?, ?, ?, ?)
                    RETURNING id, user_id, full_name, relationship, gender, birth_date, email, created_at, updated_at
                    """.trimIndent()
                ).use { stmt ->
                    stmt.setObject(1, userUuid)
                    stmt.setString(2, req.fullName.trim())
                    stmt.setString(3, req.relationship.trim().lowercase())
                    if (req.gender.isNullOrBlank()) stmt.setNull(4, Types.VARCHAR) else stmt.setString(4, req.gender.trim())
                    if (req.birthDate.isNullOrBlank()) stmt.setNull(5, Types.DATE) else stmt.setDate(5, Date.valueOf(req.birthDate.trim()))
                    if (req.email.isNullOrBlank()) stmt.setNull(6, Types.VARCHAR) else stmt.setString(6, req.email.trim())

                    stmt.executeQuery().use { rs ->
                        rs.next()
                        call.respond(
                            HttpStatusCode.Created,
                            FamilyMember(
                                id = rs.getObject("id", UUID::class.java).toString(),
                                userId = rs.getObject("user_id", UUID::class.java).toString(),
                                fullName = rs.getString("full_name"),
                                relationship = rs.getString("relationship"),
                                gender = rs.getString("gender"),
                                birthDate = rs.getDate("birth_date")?.toString(),
                                email = rs.getString("email"),
                                createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                            )
                        )
                    }
                }
            }
        }

        // 3. Measurements
        get("/measurements") {
            val memberUuid = call.request.queryParameters["memberId"]?.let {
                parseUuidOrNull(it) ?: return@get call.respond(HttpStatusCode.BadRequest, ErrorResponse("Invalid memberId UUID"))
            }
            val conn = DatabaseConfig.getConnection()
                ?: return@get call.respond(HttpStatusCode.ServiceUnavailable, ErrorResponse("PostgreSQL is not connected."))

            conn.use { c ->
                val sql = if (memberUuid != null) {
                    "SELECT id, family_member_id, category, measurement_type, value, unit, measured_at, source, notes, created_at, updated_at FROM measurements WHERE family_member_id = ? ORDER BY measured_at DESC"
                } else {
                    "SELECT id, family_member_id, category, measurement_type, value, unit, measured_at, source, notes, created_at, updated_at FROM measurements ORDER BY measured_at DESC"
                }
                c.prepareStatement(sql).use { stmt ->
                    if (memberUuid != null) stmt.setObject(1, memberUuid)
                    val list = mutableListOf<Measurement>()
                    stmt.executeQuery().use { rs ->
                        while (rs.next()) {
                            list.add(
                                Measurement(
                                    id = rs.getObject("id", UUID::class.java).toString(),
                                    familyMemberId = rs.getObject("family_member_id", UUID::class.java).toString(),
                                    category = rs.getString("category"),
                                    measurementType = rs.getString("measurement_type"),
                                    value = rs.getBigDecimal("value").toDouble(),
                                    unit = rs.getString("unit"),
                                    measuredAt = rs.getTimestamp("measured_at").toInstant().toString(),
                                    source = rs.getString("source"),
                                    notes = rs.getString("notes"),
                                    createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                    updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                                )
                            )
                        }
                    }
                    call.respond(list)
                }
            }
        }

        post("/measurements") {
            val req = call.receive<CreateMeasurementRequest>()
            val memberUuid = parseUuidOrNull(req.familyMemberId)
                ?: return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("Valid familyMemberId UUID is required"))
            if (req.value <= 0) {
                return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("value must be greater than 0"))
            }
            val conn = DatabaseConfig.getConnection()
                ?: return@post call.respond(HttpStatusCode.ServiceUnavailable, ErrorResponse("PostgreSQL is not connected."))

            conn.use { c ->
                c.prepareStatement(
                    """
                    INSERT INTO measurements (family_member_id, category, measurement_type, value, unit, source, notes)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    RETURNING id, family_member_id, category, measurement_type, value, unit, measured_at, source, notes, created_at, updated_at
                    """.trimIndent()
                ).use { stmt ->
                    stmt.setObject(1, memberUuid)
                    stmt.setString(2, req.category.trim().lowercase())
                    stmt.setString(3, req.measurementType.trim())
                    stmt.setBigDecimal(4, BigDecimal.valueOf(req.value))
                    stmt.setString(5, req.unit.trim().lowercase())
                    stmt.setString(6, req.source.trim().lowercase())
                    if (req.notes.isNullOrBlank()) stmt.setNull(7, Types.VARCHAR) else stmt.setString(7, req.notes.trim())
                    stmt.executeQuery().use { rs ->
                        rs.next()
                        call.respond(
                            HttpStatusCode.Created,
                            Measurement(
                                id = rs.getObject("id", UUID::class.java).toString(),
                                familyMemberId = rs.getObject("family_member_id", UUID::class.java).toString(),
                                category = rs.getString("category"),
                                measurementType = rs.getString("measurement_type"),
                                value = rs.getBigDecimal("value").toDouble(),
                                unit = rs.getString("unit"),
                                measuredAt = rs.getTimestamp("measured_at").toInstant().toString(),
                                source = rs.getString("source"),
                                notes = rs.getString("notes"),
                                createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                            )
                        )
                    }
                }
            }
        }

        // 4. Brands
        get("/brands") {
            val conn = DatabaseConfig.getConnection()
                ?: return@get call.respond(HttpStatusCode.ServiceUnavailable, ErrorResponse("PostgreSQL is not connected."))

            conn.use { c ->
                c.prepareStatement(
                    "SELECT id, name, category, country_code, website_url, created_at, updated_at FROM brands ORDER BY name"
                ).use { stmt ->
                    val list = mutableListOf<Brand>()
                    stmt.executeQuery().use { rs ->
                        while (rs.next()) {
                            list.add(
                                Brand(
                                    id = rs.getObject("id", UUID::class.java).toString(),
                                    name = rs.getString("name"),
                                    category = rs.getString("category"),
                                    countryCode = rs.getString("country_code"),
                                    websiteUrl = rs.getString("website_url"),
                                    createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                    updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                                )
                            )
                        }
                    }
                    call.respond(list)
                }
            }
        }

        post("/brands") {
            val req = call.receive<CreateBrandRequest>()
            if (req.name.isBlank()) {
                return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("name is required"))
            }
            val conn = DatabaseConfig.getConnection()
                ?: return@post call.respond(HttpStatusCode.ServiceUnavailable, ErrorResponse("PostgreSQL is not connected."))

            conn.use { c ->
                c.prepareStatement(
                    """
                    INSERT INTO brands (name, category, country_code, website_url)
                    VALUES (?, ?, ?, ?)
                    RETURNING id, name, category, country_code, website_url, created_at, updated_at
                    """.trimIndent()
                ).use { stmt ->
                    stmt.setString(1, req.name.trim())
                    stmt.setString(2, req.category.trim().lowercase())
                    if (req.countryCode.isNullOrBlank()) stmt.setNull(3, Types.CHAR) else stmt.setString(3, req.countryCode.trim().uppercase())
                    if (req.websiteUrl.isNullOrBlank()) stmt.setNull(4, Types.VARCHAR) else stmt.setString(4, req.websiteUrl.trim())
                    stmt.executeQuery().use { rs ->
                        rs.next()
                        call.respond(
                            HttpStatusCode.Created,
                            Brand(
                                id = rs.getObject("id", UUID::class.java).toString(),
                                name = rs.getString("name"),
                                category = rs.getString("category"),
                                countryCode = rs.getString("country_code"),
                                websiteUrl = rs.getString("website_url"),
                                createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                            )
                        )
                    }
                }
            }
        }

        // 5. Sizes
        get("/sizes") {
            val memberUuid = call.request.queryParameters["memberId"]?.let {
                parseUuidOrNull(it) ?: return@get call.respond(HttpStatusCode.BadRequest, ErrorResponse("Invalid memberId UUID"))
            }
            val conn = DatabaseConfig.getConnection()
                ?: return@get call.respond(HttpStatusCode.ServiceUnavailable, ErrorResponse("PostgreSQL is not connected."))

            conn.use { c ->
                val sql = if (memberUuid != null) {
                    "SELECT id, family_member_id, brand_id, category, size_label, fit_preference, confidence, notes, created_at, updated_at FROM sizes WHERE family_member_id = ? ORDER BY updated_at DESC"
                } else {
                    "SELECT id, family_member_id, brand_id, category, size_label, fit_preference, confidence, notes, created_at, updated_at FROM sizes ORDER BY updated_at DESC"
                }
                c.prepareStatement(sql).use { stmt ->
                    if (memberUuid != null) stmt.setObject(1, memberUuid)
                    val list = mutableListOf<SavedSize>()
                    stmt.executeQuery().use { rs ->
                        while (rs.next()) {
                            list.add(
                                SavedSize(
                                    id = rs.getObject("id", UUID::class.java).toString(),
                                    familyMemberId = rs.getObject("family_member_id", UUID::class.java).toString(),
                                    brandId = rs.getObject("brand_id", UUID::class.java).toString(),
                                    category = rs.getString("category"),
                                    sizeLabel = rs.getString("size_label"),
                                    fitPreference = rs.getString("fit_preference"),
                                    confidence = rs.getString("confidence"),
                                    notes = rs.getString("notes"),
                                    createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                    updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                                )
                            )
                        }
                    }
                    call.respond(list)
                }
            }
        }

        post("/sizes") {
            val req = call.receive<CreateSizeRequest>()
            val memberUuid = parseUuidOrNull(req.familyMemberId)
                ?: return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("Valid familyMemberId UUID is required"))
            val brandUuid = parseUuidOrNull(req.brandId)
                ?: return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("Valid brandId UUID is required"))
            val conn = DatabaseConfig.getConnection()
                ?: return@post call.respond(HttpStatusCode.ServiceUnavailable, ErrorResponse("PostgreSQL is not connected."))

            conn.use { c ->
                c.prepareStatement(
                    """
                    INSERT INTO sizes (family_member_id, brand_id, category, size_label, fit_preference, confidence, notes)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    RETURNING id, family_member_id, brand_id, category, size_label, fit_preference, confidence, notes, created_at, updated_at
                    """.trimIndent()
                ).use { stmt ->
                    stmt.setObject(1, memberUuid)
                    stmt.setObject(2, brandUuid)
                    stmt.setString(3, req.category.trim().lowercase())
                    stmt.setString(4, req.sizeLabel.trim())
                    stmt.setString(5, req.fitPreference.trim().lowercase())
                    stmt.setString(6, req.confidence.trim().lowercase())
                    if (req.notes.isNullOrBlank()) stmt.setNull(7, Types.VARCHAR) else stmt.setString(7, req.notes.trim())
                    stmt.executeQuery().use { rs ->
                        rs.next()
                        call.respond(
                            HttpStatusCode.Created,
                            SavedSize(
                                id = rs.getObject("id", UUID::class.java).toString(),
                                familyMemberId = rs.getObject("family_member_id", UUID::class.java).toString(),
                                brandId = rs.getObject("brand_id", UUID::class.java).toString(),
                                category = rs.getString("category"),
                                sizeLabel = rs.getString("size_label"),
                                fitPreference = rs.getString("fit_preference"),
                                confidence = rs.getString("confidence"),
                                notes = rs.getString("notes"),
                                createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                            )
                        )
                    }
                }
            }
        }

        // 6. Purchases
        get("/purchases") {
            val memberUuid = call.request.queryParameters["memberId"]?.let {
                parseUuidOrNull(it) ?: return@get call.respond(HttpStatusCode.BadRequest, ErrorResponse("Invalid memberId UUID"))
            }
            val conn = DatabaseConfig.getConnection()
                ?: return@get call.respond(HttpStatusCode.ServiceUnavailable, ErrorResponse("PostgreSQL is not connected."))

            conn.use { c ->
                val sql = if (memberUuid != null) {
                    "SELECT id, family_member_id, brand_id, item_name, category, size_label, price, currency, purchased_at, store_name, fit_rating, status, created_at, updated_at FROM purchases WHERE family_member_id = ? ORDER BY purchased_at DESC"
                } else {
                    "SELECT id, family_member_id, brand_id, item_name, category, size_label, price, currency, purchased_at, store_name, fit_rating, status, created_at, updated_at FROM purchases ORDER BY purchased_at DESC"
                }
                c.prepareStatement(sql).use { stmt ->
                    if (memberUuid != null) stmt.setObject(1, memberUuid)
                    val list = mutableListOf<Purchase>()
                    stmt.executeQuery().use { rs ->
                        while (rs.next()) {
                            val ratingVal = rs.getShort("fit_rating")
                            val rating = if (rs.wasNull()) null else ratingVal.toInt()
                            list.add(
                                Purchase(
                                    id = rs.getObject("id", UUID::class.java).toString(),
                                    familyMemberId = rs.getObject("family_member_id", UUID::class.java).toString(),
                                    brandId = rs.getObject("brand_id", UUID::class.java)?.toString(),
                                    itemName = rs.getString("item_name"),
                                    category = rs.getString("category"),
                                    sizeLabel = rs.getString("size_label"),
                                    price = rs.getBigDecimal("price")?.toDouble(),
                                    currency = rs.getString("currency"),
                                    purchasedAt = rs.getDate("purchased_at").toString(),
                                    storeName = rs.getString("store_name"),
                                    fitRating = rating,
                                    status = rs.getString("status"),
                                    createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                    updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                                )
                            )
                        }
                    }
                    call.respond(list)
                }
            }
        }

        post("/purchases") {
            val req = call.receive<CreatePurchaseRequest>()
            val memberUuid = parseUuidOrNull(req.familyMemberId)
                ?: return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("Valid familyMemberId UUID is required"))
            val brandUuid = if (req.brandId.isNullOrBlank()) null else parseUuidOrNull(req.brandId)
                ?: return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("Invalid brandId UUID"))
            val conn = DatabaseConfig.getConnection()
                ?: return@post call.respond(HttpStatusCode.ServiceUnavailable, ErrorResponse("PostgreSQL is not connected."))

            conn.use { c ->
                c.prepareStatement(
                    """
                    INSERT INTO purchases (family_member_id, brand_id, item_name, category, size_label, price, currency, purchased_at, store_name, fit_rating, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_DATE), ?, ?, ?)
                    RETURNING id, family_member_id, brand_id, item_name, category, size_label, price, currency, purchased_at, store_name, fit_rating, status, created_at, updated_at
                    """.trimIndent()
                ).use { stmt ->
                    stmt.setObject(1, memberUuid)
                    if (brandUuid == null) stmt.setNull(2, Types.OTHER) else stmt.setObject(2, brandUuid)
                    stmt.setString(3, req.itemName.trim())
                    stmt.setString(4, req.category.trim().lowercase())
                    if (req.sizeLabel.isNullOrBlank()) stmt.setNull(5, Types.VARCHAR) else stmt.setString(5, req.sizeLabel.trim())
                    if (req.price == null) stmt.setNull(6, Types.NUMERIC) else stmt.setBigDecimal(6, BigDecimal.valueOf(req.price))
                    stmt.setString(7, req.currency.trim().uppercase())
                    if (req.purchasedAt.isNullOrBlank()) stmt.setNull(8, Types.DATE) else stmt.setDate(8, Date.valueOf(req.purchasedAt.trim()))
                    if (req.storeName.isNullOrBlank()) stmt.setNull(9, Types.VARCHAR) else stmt.setString(9, req.storeName.trim())
                    if (req.fitRating == null) stmt.setNull(10, Types.SMALLINT) else stmt.setShort(10, req.fitRating.toShort())
                    stmt.setString(11, req.status.trim().lowercase())
                    stmt.executeQuery().use { rs ->
                        rs.next()
                        val ratingVal = rs.getShort("fit_rating")
                        val rating = if (rs.wasNull()) null else ratingVal.toInt()
                        call.respond(
                            HttpStatusCode.Created,
                            Purchase(
                                id = rs.getObject("id", UUID::class.java).toString(),
                                familyMemberId = rs.getObject("family_member_id", UUID::class.java).toString(),
                                brandId = rs.getObject("brand_id", UUID::class.java)?.toString(),
                                itemName = rs.getString("item_name"),
                                category = rs.getString("category"),
                                sizeLabel = rs.getString("size_label"),
                                price = rs.getBigDecimal("price")?.toDouble(),
                                currency = rs.getString("currency"),
                                purchasedAt = rs.getDate("purchased_at").toString(),
                                storeName = rs.getString("store_name"),
                                fitRating = rating,
                                status = rs.getString("status"),
                                createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                            )
                        )
                    }
                }
            }
        }

        // 7. Notes
        get("/notes") {
            val memberUuid = call.request.queryParameters["memberId"]?.let {
                parseUuidOrNull(it) ?: return@get call.respond(HttpStatusCode.BadRequest, ErrorResponse("Invalid memberId UUID"))
            }
            val conn = DatabaseConfig.getConnection()
                ?: return@get call.respond(HttpStatusCode.ServiceUnavailable, ErrorResponse("PostgreSQL is not connected."))

            conn.use { c ->
                val sql = if (memberUuid != null) {
                    "SELECT id, user_id, family_member_id, brand_id, purchase_id, title, content, created_at, updated_at FROM notes WHERE family_member_id = ? ORDER BY created_at DESC"
                } else {
                    "SELECT id, user_id, family_member_id, brand_id, purchase_id, title, content, created_at, updated_at FROM notes ORDER BY created_at DESC"
                }
                c.prepareStatement(sql).use { stmt ->
                    if (memberUuid != null) stmt.setObject(1, memberUuid)
                    val list = mutableListOf<NoteItem>()
                    stmt.executeQuery().use { rs ->
                        while (rs.next()) {
                            list.add(
                                NoteItem(
                                    id = rs.getObject("id", UUID::class.java).toString(),
                                    userId = rs.getObject("user_id", UUID::class.java).toString(),
                                    familyMemberId = rs.getObject("family_member_id", UUID::class.java)?.toString(),
                                    brandId = rs.getObject("brand_id", UUID::class.java)?.toString(),
                                    purchaseId = rs.getObject("purchase_id", UUID::class.java)?.toString(),
                                    title = rs.getString("title"),
                                    content = rs.getString("content"),
                                    createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                    updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                                )
                            )
                        }
                    }
                    call.respond(list)
                }
            }
        }

        post("/notes") {
            val req = call.receive<CreateNoteRequest>()
            val userUuid = parseUuidOrNull(req.userId)
                ?: return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("Valid userId UUID is required"))
            val memberUuid = if (req.familyMemberId.isNullOrBlank()) null else parseUuidOrNull(req.familyMemberId)
                ?: return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("Invalid familyMemberId UUID"))
            val brandUuid = if (req.brandId.isNullOrBlank()) null else parseUuidOrNull(req.brandId)
                ?: return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("Invalid brandId UUID"))
            val purchaseUuid = if (req.purchaseId.isNullOrBlank()) null else parseUuidOrNull(req.purchaseId)
                ?: return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("Invalid purchaseId UUID"))
            if (req.content.isBlank()) {
                return@post call.respond(HttpStatusCode.BadRequest, ErrorResponse("content is required"))
            }
            val conn = DatabaseConfig.getConnection()
                ?: return@post call.respond(HttpStatusCode.ServiceUnavailable, ErrorResponse("PostgreSQL is not connected."))

            conn.use { c ->
                c.prepareStatement(
                    """
                    INSERT INTO notes (user_id, family_member_id, brand_id, purchase_id, title, content)
                    VALUES (?, ?, ?, ?, ?, ?)
                    RETURNING id, user_id, family_member_id, brand_id, purchase_id, title, content, created_at, updated_at
                    """.trimIndent()
                ).use { stmt ->
                    stmt.setObject(1, userUuid)
                    if (memberUuid == null) stmt.setNull(2, Types.OTHER) else stmt.setObject(2, memberUuid)
                    if (brandUuid == null) stmt.setNull(3, Types.OTHER) else stmt.setObject(3, brandUuid)
                    if (purchaseUuid == null) stmt.setNull(4, Types.OTHER) else stmt.setObject(4, purchaseUuid)
                    if (req.title.isNullOrBlank()) stmt.setNull(5, Types.VARCHAR) else stmt.setString(5, req.title.trim())
                    stmt.setString(6, req.content.trim())
                    stmt.executeQuery().use { rs ->
                        rs.next()
                        call.respond(
                            HttpStatusCode.Created,
                            NoteItem(
                                id = rs.getObject("id", UUID::class.java).toString(),
                                userId = rs.getObject("user_id", UUID::class.java).toString(),
                                familyMemberId = rs.getObject("family_member_id", UUID::class.java)?.toString(),
                                brandId = rs.getObject("brand_id", UUID::class.java)?.toString(),
                                purchaseId = rs.getObject("purchase_id", UUID::class.java)?.toString(),
                                title = rs.getString("title"),
                                content = rs.getString("content"),
                                createdAt = rs.getTimestamp("created_at").toInstant().toString(),
                                updatedAt = rs.getTimestamp("updated_at").toInstant().toString()
                            )
                        )
                    }
                }
            }
        }
    }
}
