package com.familygrid.repositories

import com.familygrid.config.DatabaseConfig
import com.familygrid.exceptions.DatabaseUnavailableException
import com.familygrid.models.*
import java.math.BigDecimal
import java.sql.Date
import java.sql.ResultSet
import java.sql.Types
import java.util.UUID

interface FamilyGridRepository {
    fun isDatabaseHealthy(): Boolean
    fun sslMode(): String

    // Users
    fun listUsers(): List<UserSummary>
    fun createUser(email: String, fullName: String, passwordHash: String): UserSummary

    // Family Members
    fun listMembers(): List<FamilyMember>
    fun getMember(id: UUID): FamilyMember?
    fun createMember(req: CreateMemberRequest, userId: UUID, birthDate: java.time.LocalDate?): FamilyMember
    fun updateMember(id: UUID, req: UpdateMemberRequest, birthDate: java.time.LocalDate?): FamilyMember?
    fun deleteMember(id: UUID): Boolean

    // Measurements
    fun listMeasurements(memberId: UUID?): List<Measurement>
    fun createMeasurement(req: CreateMeasurementRequest, memberId: UUID): Measurement
    fun updateMeasurement(id: UUID, req: UpdateMeasurementRequest): Measurement?
    fun deleteMeasurement(id: UUID): Boolean

    // Brands
    fun listBrands(): List<Brand>
    fun createBrand(req: CreateBrandRequest): Brand
    fun updateBrand(id: UUID, req: UpdateBrandRequest): Brand?
    fun deleteBrand(id: UUID): Boolean

    // Sizes
    fun listSizes(memberId: UUID?): List<SavedSize>
    fun createSize(req: CreateSizeRequest, memberId: UUID, brandId: UUID): SavedSize
    fun updateSize(id: UUID, req: UpdateSizeRequest, brandId: UUID): SavedSize?
    fun deleteSize(id: UUID): Boolean

    // Purchases
    fun listPurchases(memberId: UUID?): List<Purchase>
    fun createPurchase(req: CreatePurchaseRequest, memberId: UUID, brandId: UUID?, purchasedAt: java.time.LocalDate?): Purchase
    fun updatePurchase(id: UUID, req: UpdatePurchaseRequest, brandId: UUID?, purchasedAt: java.time.LocalDate?): Purchase?
    fun deletePurchase(id: UUID): Boolean

    // Notes
    fun listNotes(memberId: UUID?): List<NoteItem>
    fun createNote(req: CreateNoteRequest, userId: UUID, memberId: UUID?, brandId: UUID?, purchaseId: UUID?): NoteItem
    fun updateNote(id: UUID, req: UpdateNoteRequest, memberId: UUID?, brandId: UUID?, purchaseId: UUID?): NoteItem?
    fun deleteNote(id: UUID): Boolean

    // Search
    fun search(query: String, type: String): SearchResponse
}

class PostgresFamilyGridRepository : FamilyGridRepository {

    override fun isDatabaseHealthy(): Boolean = DatabaseConfig.isHealthy()
    override fun sslMode(): String = DatabaseConfig.sslMode()

    private fun <T> withConnection(block: (java.sql.Connection) -> T): T {
        val conn = DatabaseConfig.getConnection() ?: throw DatabaseUnavailableException()
        return conn.use(block)
    }

    override fun listUsers(): List<UserSummary> = withConnection { c ->
        val list = mutableListOf<UserSummary>()
        c.prepareStatement(
            "SELECT id, email, full_name, is_active, created_at, updated_at FROM users ORDER BY created_at"
        ).use { stmt ->
            stmt.executeQuery().use { rs ->
                while (rs.next()) list.add(rs.toUserSummary())
            }
        }
        list
    }

    override fun createUser(email: String, fullName: String, passwordHash: String): UserSummary = withConnection { c ->
        c.prepareStatement(
            """
            INSERT INTO users (email, full_name, password_hash)
            VALUES (?, ?, ?)
            RETURNING id, email, full_name, is_active, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            stmt.setString(1, email)
            stmt.setString(2, fullName)
            stmt.setString(3, passwordHash)
            stmt.executeQuery().use { rs ->
                rs.next()
                rs.toUserSummary()
            }
        }
    }

    override fun listMembers(): List<FamilyMember> = withConnection { c ->
        val list = mutableListOf<FamilyMember>()
        c.prepareStatement(
            "SELECT id, user_id, full_name, relationship, gender, birth_date, email, created_at, updated_at FROM family_members ORDER BY created_at"
        ).use { stmt ->
            stmt.executeQuery().use { rs ->
                while (rs.next()) list.add(rs.toFamilyMember())
            }
        }
        list
    }

    override fun getMember(id: UUID): FamilyMember? = withConnection { c ->
        c.prepareStatement(
            "SELECT id, user_id, full_name, relationship, gender, birth_date, email, created_at, updated_at FROM family_members WHERE id = ?"
        ).use { stmt ->
            stmt.setObject(1, id)
            stmt.executeQuery().use { rs ->
                if (rs.next()) rs.toFamilyMember() else null
            }
        }
    }

    override fun createMember(req: CreateMemberRequest, userId: UUID, birthDate: java.time.LocalDate?): FamilyMember =
        withConnection { c ->
            c.prepareStatement(
                """
                INSERT INTO family_members (user_id, full_name, relationship, gender, birth_date, email)
                VALUES (?, ?, ?, ?, ?, ?)
                RETURNING id, user_id, full_name, relationship, gender, birth_date, email, created_at, updated_at
                """.trimIndent()
            ).use { stmt ->
                stmt.setObject(1, userId)
                stmt.setString(2, req.fullName)
                stmt.setString(3, req.relationship)
                stmt.setNullableString(4, req.gender)
                if (birthDate == null) stmt.setNull(5, Types.DATE) else stmt.setDate(5, Date.valueOf(birthDate))
                stmt.setNullableString(6, req.email)
                stmt.executeQuery().use { rs ->
                    rs.next()
                    rs.toFamilyMember()
                }
            }
        }

    override fun updateMember(id: UUID, req: UpdateMemberRequest, birthDate: java.time.LocalDate?): FamilyMember? =
        withConnection { c ->
            c.prepareStatement(
                """
                UPDATE family_members
                SET full_name = ?, relationship = ?, gender = ?, birth_date = ?, email = ?
                WHERE id = ?
                RETURNING id, user_id, full_name, relationship, gender, birth_date, email, created_at, updated_at
                """.trimIndent()
            ).use { stmt ->
                stmt.setString(1, req.fullName)
                stmt.setString(2, req.relationship)
                stmt.setNullableString(3, req.gender)
                if (birthDate == null) stmt.setNull(4, Types.DATE) else stmt.setDate(4, Date.valueOf(birthDate))
                stmt.setNullableString(5, req.email)
                stmt.setObject(6, id)
                stmt.executeQuery().use { rs ->
                    if (rs.next()) rs.toFamilyMember() else null
                }
            }
        }

    override fun deleteMember(id: UUID): Boolean = deleteById("family_members", id)

    override fun listMeasurements(memberId: UUID?): List<Measurement> = withConnection { c ->
        val sql = if (memberId != null) {
            "SELECT id, family_member_id, category, measurement_type, value, unit, measured_at, source, notes, created_at, updated_at FROM measurements WHERE family_member_id = ? ORDER BY measured_at DESC"
        } else {
            "SELECT id, family_member_id, category, measurement_type, value, unit, measured_at, source, notes, created_at, updated_at FROM measurements ORDER BY measured_at DESC"
        }
        c.prepareStatement(sql).use { stmt ->
            if (memberId != null) stmt.setObject(1, memberId)
            val list = mutableListOf<Measurement>()
            stmt.executeQuery().use { rs ->
                while (rs.next()) list.add(rs.toMeasurement())
            }
            list
        }
    }

    override fun createMeasurement(req: CreateMeasurementRequest, memberId: UUID): Measurement = withConnection { c ->
        c.prepareStatement(
            """
            INSERT INTO measurements (family_member_id, category, measurement_type, value, unit, source, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            RETURNING id, family_member_id, category, measurement_type, value, unit, measured_at, source, notes, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            stmt.setObject(1, memberId)
            stmt.setString(2, req.category)
            stmt.setString(3, req.measurementType)
            stmt.setBigDecimal(4, BigDecimal.valueOf(req.value))
            stmt.setString(5, req.unit)
            stmt.setString(6, req.source)
            stmt.setNullableString(7, req.notes)
            stmt.executeQuery().use { rs ->
                rs.next()
                rs.toMeasurement()
            }
        }
    }

    override fun deleteMeasurement(id: UUID): Boolean = deleteById("measurements", id)

    override fun updateMeasurement(id: UUID, req: UpdateMeasurementRequest): Measurement? = withConnection { c ->
        c.prepareStatement(
            """
            UPDATE measurements
            SET category = ?, measurement_type = ?, value = ?, unit = ?, source = ?, notes = ?
            WHERE id = ?
            RETURNING id, family_member_id, category, measurement_type, value, unit, measured_at, source, notes, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            stmt.setString(1, req.category)
            stmt.setString(2, req.measurementType)
            stmt.setBigDecimal(3, BigDecimal.valueOf(req.value))
            stmt.setString(4, req.unit)
            stmt.setString(5, req.source)
            stmt.setNullableString(6, req.notes)
            stmt.setObject(7, id)
            stmt.executeQuery().use { rs ->
                if (rs.next()) rs.toMeasurement() else null
            }
        }
    }

    override fun listBrands(): List<Brand> = withConnection { c ->
        val list = mutableListOf<Brand>()
        c.prepareStatement(
            "SELECT id, name, category, country_code, website_url, created_at, updated_at FROM brands ORDER BY name"
        ).use { stmt ->
            stmt.executeQuery().use { rs ->
                while (rs.next()) list.add(rs.toBrand())
            }
        }
        list
    }

    override fun createBrand(req: CreateBrandRequest): Brand = withConnection { c ->
        c.prepareStatement(
            """
            INSERT INTO brands (name, category, country_code, website_url)
            VALUES (?, ?, ?, ?)
            RETURNING id, name, category, country_code, website_url, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            stmt.setString(1, req.name)
            stmt.setString(2, req.category)
            if (req.countryCode.isNullOrBlank()) stmt.setNull(3, Types.CHAR) else stmt.setString(3, req.countryCode)
            stmt.setNullableString(4, req.websiteUrl)
            stmt.executeQuery().use { rs ->
                rs.next()
                rs.toBrand()
            }
        }
    }

    override fun deleteBrand(id: UUID): Boolean = deleteById("brands", id)

    override fun updateBrand(id: UUID, req: UpdateBrandRequest): Brand? = withConnection { c ->
        c.prepareStatement(
            """
            UPDATE brands
            SET name = ?, category = ?, country_code = ?, website_url = ?
            WHERE id = ?
            RETURNING id, name, category, country_code, website_url, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            stmt.setString(1, req.name)
            stmt.setString(2, req.category)
            if (req.countryCode.isNullOrBlank()) stmt.setNull(3, Types.CHAR) else stmt.setString(3, req.countryCode)
            stmt.setNullableString(4, req.websiteUrl)
            stmt.setObject(5, id)
            stmt.executeQuery().use { rs ->
                if (rs.next()) rs.toBrand() else null
            }
        }
    }

    override fun listSizes(memberId: UUID?): List<SavedSize> = withConnection { c ->
        val sql = if (memberId != null) {
            "SELECT id, family_member_id, brand_id, category, size_label, fit_preference, confidence, notes, created_at, updated_at FROM sizes WHERE family_member_id = ? ORDER BY updated_at DESC"
        } else {
            "SELECT id, family_member_id, brand_id, category, size_label, fit_preference, confidence, notes, created_at, updated_at FROM sizes ORDER BY updated_at DESC"
        }
        c.prepareStatement(sql).use { stmt ->
            if (memberId != null) stmt.setObject(1, memberId)
            val list = mutableListOf<SavedSize>()
            stmt.executeQuery().use { rs ->
                while (rs.next()) list.add(rs.toSavedSize())
            }
            list
        }
    }

    override fun createSize(req: CreateSizeRequest, memberId: UUID, brandId: UUID): SavedSize = withConnection { c ->
        c.prepareStatement(
            """
            INSERT INTO sizes (family_member_id, brand_id, category, size_label, fit_preference, confidence, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            RETURNING id, family_member_id, brand_id, category, size_label, fit_preference, confidence, notes, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            stmt.setObject(1, memberId)
            stmt.setObject(2, brandId)
            stmt.setString(3, req.category)
            stmt.setString(4, req.sizeLabel)
            stmt.setString(5, req.fitPreference)
            stmt.setString(6, req.confidence)
            stmt.setNullableString(7, req.notes)
            stmt.executeQuery().use { rs ->
                rs.next()
                rs.toSavedSize()
            }
        }
    }

    override fun deleteSize(id: UUID): Boolean = deleteById("sizes", id)

    override fun updateSize(id: UUID, req: UpdateSizeRequest, brandId: UUID): SavedSize? = withConnection { c ->
        c.prepareStatement(
            """
            UPDATE sizes
            SET brand_id = ?, category = ?, size_label = ?, fit_preference = ?, confidence = ?, notes = ?
            WHERE id = ?
            RETURNING id, family_member_id, brand_id, category, size_label, fit_preference, confidence, notes, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            stmt.setObject(1, brandId)
            stmt.setString(2, req.category)
            stmt.setString(3, req.sizeLabel)
            stmt.setString(4, req.fitPreference)
            stmt.setString(5, req.confidence)
            stmt.setNullableString(6, req.notes)
            stmt.setObject(7, id)
            stmt.executeQuery().use { rs ->
                if (rs.next()) rs.toSavedSize() else null
            }
        }
    }

    override fun listPurchases(memberId: UUID?): List<Purchase> = withConnection { c ->
        val sql = if (memberId != null) {
            "SELECT id, family_member_id, brand_id, item_name, category, size_label, price, currency, purchased_at, store_name, fit_rating, status, notes, created_at, updated_at FROM purchases WHERE family_member_id = ? ORDER BY purchased_at DESC"
        } else {
            "SELECT id, family_member_id, brand_id, item_name, category, size_label, price, currency, purchased_at, store_name, fit_rating, status, notes, created_at, updated_at FROM purchases ORDER BY purchased_at DESC"
        }
        c.prepareStatement(sql).use { stmt ->
            if (memberId != null) stmt.setObject(1, memberId)
            val list = mutableListOf<Purchase>()
            stmt.executeQuery().use { rs ->
                while (rs.next()) list.add(rs.toPurchase())
            }
            list
        }
    }

    override fun createPurchase(
        req: CreatePurchaseRequest,
        memberId: UUID,
        brandId: UUID?,
        purchasedAt: java.time.LocalDate?
    ): Purchase = withConnection { c ->
        c.prepareStatement(
            """
            INSERT INTO purchases (family_member_id, brand_id, item_name, category, size_label, price, currency, purchased_at, store_name, fit_rating, status, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_DATE), ?, ?, ?, ?)
            RETURNING id, family_member_id, brand_id, item_name, category, size_label, price, currency, purchased_at, store_name, fit_rating, status, notes, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            stmt.setObject(1, memberId)
            if (brandId == null) stmt.setNull(2, Types.OTHER) else stmt.setObject(2, brandId)
            stmt.setString(3, req.itemName)
            stmt.setString(4, req.category)
            stmt.setNullableString(5, req.sizeLabel)
            if (req.price == null) stmt.setNull(6, Types.NUMERIC) else stmt.setBigDecimal(6, BigDecimal.valueOf(req.price))
            stmt.setString(7, req.currency)
            if (purchasedAt == null) stmt.setNull(8, Types.DATE) else stmt.setDate(8, Date.valueOf(purchasedAt))
            stmt.setNullableString(9, req.storeName)
            if (req.fitRating == null) stmt.setNull(10, Types.SMALLINT) else stmt.setShort(10, req.fitRating.toShort())
            stmt.setString(11, req.status)
            stmt.setNullableString(12, req.notes)
            stmt.executeQuery().use { rs ->
                rs.next()
                rs.toPurchase()
            }
        }
    }

    override fun updatePurchase(
        id: UUID,
        req: UpdatePurchaseRequest,
        brandId: UUID?,
        purchasedAt: java.time.LocalDate?
    ): Purchase? = withConnection { c ->
        c.prepareStatement(
            """
            UPDATE purchases
            SET brand_id = ?, item_name = ?, category = ?, size_label = ?, price = ?, currency = ?,
                purchased_at = COALESCE(?, purchased_at), store_name = ?, fit_rating = ?, status = ?, notes = ?
            WHERE id = ?
            RETURNING id, family_member_id, brand_id, item_name, category, size_label, price, currency, purchased_at, store_name, fit_rating, status, notes, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            if (brandId == null) stmt.setNull(1, Types.OTHER) else stmt.setObject(1, brandId)
            stmt.setString(2, req.itemName)
            stmt.setString(3, req.category)
            stmt.setNullableString(4, req.sizeLabel)
            if (req.price == null) stmt.setNull(5, Types.NUMERIC) else stmt.setBigDecimal(5, BigDecimal.valueOf(req.price))
            stmt.setString(6, req.currency)
            if (purchasedAt == null) stmt.setNull(7, Types.DATE) else stmt.setDate(7, Date.valueOf(purchasedAt))
            stmt.setNullableString(8, req.storeName)
            if (req.fitRating == null) stmt.setNull(9, Types.SMALLINT) else stmt.setShort(9, req.fitRating.toShort())
            stmt.setString(10, req.status)
            stmt.setNullableString(11, req.notes)
            stmt.setObject(12, id)
            stmt.executeQuery().use { rs ->
                if (rs.next()) rs.toPurchase() else null
            }
        }
    }

    override fun deletePurchase(id: UUID): Boolean = deleteById("purchases", id)

    override fun listNotes(memberId: UUID?): List<NoteItem> = withConnection { c ->
        val sql = if (memberId != null) {
            "SELECT id, user_id, family_member_id, brand_id, purchase_id, title, content, created_at, updated_at FROM notes WHERE family_member_id = ? ORDER BY created_at DESC"
        } else {
            "SELECT id, user_id, family_member_id, brand_id, purchase_id, title, content, created_at, updated_at FROM notes ORDER BY created_at DESC"
        }
        c.prepareStatement(sql).use { stmt ->
            if (memberId != null) stmt.setObject(1, memberId)
            val list = mutableListOf<NoteItem>()
            stmt.executeQuery().use { rs ->
                while (rs.next()) list.add(rs.toNoteItem())
            }
            list
        }
    }

    override fun createNote(
        req: CreateNoteRequest,
        userId: UUID,
        memberId: UUID?,
        brandId: UUID?,
        purchaseId: UUID?
    ): NoteItem = withConnection { c ->
        c.prepareStatement(
            """
            INSERT INTO notes (user_id, family_member_id, brand_id, purchase_id, title, content)
            VALUES (?, ?, ?, ?, ?, ?)
            RETURNING id, user_id, family_member_id, brand_id, purchase_id, title, content, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            stmt.setObject(1, userId)
            if (memberId == null) stmt.setNull(2, Types.OTHER) else stmt.setObject(2, memberId)
            if (brandId == null) stmt.setNull(3, Types.OTHER) else stmt.setObject(3, brandId)
            if (purchaseId == null) stmt.setNull(4, Types.OTHER) else stmt.setObject(4, purchaseId)
            stmt.setNullableString(5, req.title)
            stmt.setString(6, req.content)
            stmt.executeQuery().use { rs ->
                rs.next()
                rs.toNoteItem()
            }
        }
    }

    override fun deleteNote(id: UUID): Boolean = deleteById("notes", id)

    override fun search(query: String, type: String): SearchResponse = withConnection { c ->
        val pattern = "%${query.trim()}%"
        val includeAll = type == "all"

        val members = if (includeAll || type == "members") {
            val list = mutableListOf<FamilyMember>()
            c.prepareStatement(
                """
                SELECT id, user_id, full_name, relationship, gender, birth_date, email, created_at, updated_at
                FROM family_members
                WHERE full_name ILIKE ? OR relationship ILIKE ? OR COALESCE(email, '') ILIKE ?
                ORDER BY full_name
                """.trimIndent()
            ).use { stmt ->
                stmt.setString(1, pattern)
                stmt.setString(2, pattern)
                stmt.setString(3, pattern)
                stmt.executeQuery().use { rs -> while (rs.next()) list.add(rs.toFamilyMember()) }
            }
            list
        } else emptyList()

        val brands = if (includeAll || type == "brands") {
            val list = mutableListOf<Brand>()
            c.prepareStatement(
                """
                SELECT id, name, category, country_code, website_url, created_at, updated_at
                FROM brands
                WHERE name ILIKE ? OR category ILIKE ? OR COALESCE(country_code, '') ILIKE ?
                ORDER BY name
                """.trimIndent()
            ).use { stmt ->
                stmt.setString(1, pattern)
                stmt.setString(2, pattern)
                stmt.setString(3, pattern)
                stmt.executeQuery().use { rs -> while (rs.next()) list.add(rs.toBrand()) }
            }
            list
        } else emptyList()

        val sizes = if (includeAll || type == "sizes") {
            val list = mutableListOf<SavedSize>()
            c.prepareStatement(
                """
                SELECT id, family_member_id, brand_id, category, size_label, fit_preference, confidence, notes, created_at, updated_at
                FROM sizes
                WHERE category ILIKE ? OR size_label ILIKE ? OR fit_preference ILIKE ? OR COALESCE(notes, '') ILIKE ?
                ORDER BY updated_at DESC
                """.trimIndent()
            ).use { stmt ->
                stmt.setString(1, pattern)
                stmt.setString(2, pattern)
                stmt.setString(3, pattern)
                stmt.setString(4, pattern)
                stmt.executeQuery().use { rs -> while (rs.next()) list.add(rs.toSavedSize()) }
            }
            list
        } else emptyList()

        val purchases = if (includeAll || type == "purchases") {
            val list = mutableListOf<Purchase>()
            c.prepareStatement(
                """
                SELECT id, family_member_id, brand_id, item_name, category, size_label, price, currency, purchased_at, store_name, fit_rating, status, notes, created_at, updated_at
                FROM purchases
                WHERE item_name ILIKE ? OR category ILIKE ? OR COALESCE(size_label, '') ILIKE ? OR status ILIKE ? OR COALESCE(notes, '') ILIKE ?
                ORDER BY purchased_at DESC
                """.trimIndent()
            ).use { stmt ->
                stmt.setString(1, pattern)
                stmt.setString(2, pattern)
                stmt.setString(3, pattern)
                stmt.setString(4, pattern)
                stmt.setString(5, pattern)
                stmt.executeQuery().use { rs -> while (rs.next()) list.add(rs.toPurchase()) }
            }
            list
        } else emptyList()

        SearchResponse(
            query = query.trim(),
            type = type,
            members = members,
            brands = brands,
            sizes = sizes,
            purchases = purchases
        )
    }

    override fun updateNote(
        id: UUID,
        req: UpdateNoteRequest,
        memberId: UUID?,
        brandId: UUID?,
        purchaseId: UUID?
    ): NoteItem? = withConnection { c ->
        c.prepareStatement(
            """
            UPDATE notes
            SET family_member_id = ?, brand_id = ?, purchase_id = ?, title = ?, content = ?
            WHERE id = ?
            RETURNING id, user_id, family_member_id, brand_id, purchase_id, title, content, created_at, updated_at
            """.trimIndent()
        ).use { stmt ->
            if (memberId == null) stmt.setNull(1, Types.OTHER) else stmt.setObject(1, memberId)
            if (brandId == null) stmt.setNull(2, Types.OTHER) else stmt.setObject(2, brandId)
            if (purchaseId == null) stmt.setNull(3, Types.OTHER) else stmt.setObject(3, purchaseId)
            stmt.setNullableString(4, req.title)
            stmt.setString(5, req.content)
            stmt.setObject(6, id)
            stmt.executeQuery().use { rs ->
                if (rs.next()) rs.toNoteItem() else null
            }
        }
    }

    private fun deleteById(table: String, id: UUID): Boolean = withConnection { c ->
        // Table name is strictly internal (never user input)
        c.prepareStatement("DELETE FROM $table WHERE id = ?").use { stmt ->
            stmt.setObject(1, id)
            stmt.executeUpdate() > 0
        }
    }

    private fun java.sql.PreparedStatement.setNullableString(index: Int, value: String?) {
        if (value.isNullOrBlank()) setNull(index, Types.VARCHAR) else setString(index, value.trim())
    }

    private fun ResultSet.toUserSummary() = UserSummary(
        id = getObject("id", UUID::class.java).toString(),
        email = getString("email"),
        fullName = getString("full_name"),
        isActive = getBoolean("is_active"),
        createdAt = getTimestamp("created_at").toInstant().toString(),
        updatedAt = getTimestamp("updated_at").toInstant().toString()
    )

    private fun ResultSet.toFamilyMember() = FamilyMember(
        id = getObject("id", UUID::class.java).toString(),
        userId = getObject("user_id", UUID::class.java).toString(),
        fullName = getString("full_name"),
        relationship = getString("relationship"),
        gender = getString("gender"),
        birthDate = getDate("birth_date")?.toString(),
        email = getString("email"),
        createdAt = getTimestamp("created_at").toInstant().toString(),
        updatedAt = getTimestamp("updated_at").toInstant().toString()
    )

    private fun ResultSet.toMeasurement() = Measurement(
        id = getObject("id", UUID::class.java).toString(),
        familyMemberId = getObject("family_member_id", UUID::class.java).toString(),
        category = getString("category"),
        measurementType = getString("measurement_type"),
        value = getBigDecimal("value").toDouble(),
        unit = getString("unit"),
        measuredAt = getTimestamp("measured_at").toInstant().toString(),
        source = getString("source"),
        notes = getString("notes"),
        createdAt = getTimestamp("created_at").toInstant().toString(),
        updatedAt = getTimestamp("updated_at").toInstant().toString()
    )

    private fun ResultSet.toBrand() = Brand(
        id = getObject("id", UUID::class.java).toString(),
        name = getString("name"),
        category = getString("category"),
        countryCode = getString("country_code"),
        websiteUrl = getString("website_url"),
        createdAt = getTimestamp("created_at").toInstant().toString(),
        updatedAt = getTimestamp("updated_at").toInstant().toString()
    )

    private fun ResultSet.toSavedSize() = SavedSize(
        id = getObject("id", UUID::class.java).toString(),
        familyMemberId = getObject("family_member_id", UUID::class.java).toString(),
        brandId = getObject("brand_id", UUID::class.java).toString(),
        category = getString("category"),
        sizeLabel = getString("size_label"),
        fitPreference = getString("fit_preference"),
        confidence = getString("confidence"),
        notes = getString("notes"),
        createdAt = getTimestamp("created_at").toInstant().toString(),
        updatedAt = getTimestamp("updated_at").toInstant().toString()
    )

    private fun ResultSet.toPurchase(): Purchase {
        val ratingVal = getShort("fit_rating")
        val rating = if (wasNull()) null else ratingVal.toInt()
        return Purchase(
            id = getObject("id", UUID::class.java).toString(),
            familyMemberId = getObject("family_member_id", UUID::class.java).toString(),
            brandId = getObject("brand_id", UUID::class.java)?.toString(),
            itemName = getString("item_name"),
            category = getString("category"),
            sizeLabel = getString("size_label"),
            price = getBigDecimal("price")?.toDouble(),
            currency = getString("currency"),
            purchasedAt = getDate("purchased_at").toString(),
            storeName = getString("store_name"),
            fitRating = rating,
            status = getString("status"),
            notes = getString("notes"),
            createdAt = getTimestamp("created_at").toInstant().toString(),
            updatedAt = getTimestamp("updated_at").toInstant().toString()
        )
    }

    private fun ResultSet.toNoteItem() = NoteItem(
        id = getObject("id", UUID::class.java).toString(),
        userId = getObject("user_id", UUID::class.java).toString(),
        familyMemberId = getObject("family_member_id", UUID::class.java)?.toString(),
        brandId = getObject("brand_id", UUID::class.java)?.toString(),
        purchaseId = getObject("purchase_id", UUID::class.java)?.toString(),
        title = getString("title"),
        content = getString("content"),
        createdAt = getTimestamp("created_at").toInstant().toString(),
        updatedAt = getTimestamp("updated_at").toInstant().toString()
    )
}
