package com.familygrid.validation

import com.familygrid.exceptions.ValidationException
import java.time.LocalDate
import java.util.UUID

object Validators {
    private val emailRegex = Regex("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")
    private val countryCodeRegex = Regex("^[A-Z]{2}$")
    private val currencyRegex = Regex("^[A-Z]{3}$")

    val relationships = setOf("self", "spouse", "partner", "child", "parent", "sibling", "grandparent", "other", "member")
    val measurementCategories = setOf("tops", "bottoms", "footwear", "outerwear", "dresses", "accessories", "general")
    val sizeCategories = setOf("tops", "bottoms", "footwear", "outerwear", "dresses", "accessories")
    val purchaseCategories = setOf("tops", "bottoms", "footwear", "outerwear", "dresses", "accessories", "other")
    val brandCategories = setOf("apparel", "footwear", "sportswear", "kids", "luxury", "general")
    val units = setOf("cm", "in", "kg", "lb", "mm")
    val measurementSources = setOf("manual", "tailor", "store", "estimated")
    val fitPreferences = setOf("slim", "regular", "relaxed", "oversized")
    val confidences = setOf("estimated", "tried_on", "verified")
    val purchaseStatuses = setOf("ordered", "kept", "returned", "exchanged", "gifted")

    fun requireUuid(raw: String?, field: String): UUID {
        if (raw.isNullOrBlank()) throw ValidationException("$field is required.")
        return try {
            UUID.fromString(raw.trim())
        } catch (_: IllegalArgumentException) {
            throw ValidationException("$field must be a valid UUID.")
        }
    }

    fun optionalUuid(raw: String?, field: String): UUID? {
        if (raw.isNullOrBlank()) return null
        return requireUuid(raw, field)
    }

    fun requireNonBlank(raw: String?, field: String, minLen: Int = 1, maxLen: Int = 200): String {
        val value = raw?.trim().orEmpty()
        if (value.length < minLen) throw ValidationException("$field must be at least $minLen character(s).")
        if (value.length > maxLen) throw ValidationException("$field must be at most $maxLen characters.")
        return value
    }

    fun optionalEmail(raw: String?, field: String = "email"): String? {
        if (raw.isNullOrBlank()) return null
        val value = raw.trim().lowercase()
        if (!emailRegex.matches(value)) throw ValidationException("$field must be a valid email address.")
        return value
    }

    fun requireEmail(raw: String?, field: String = "email"): String {
        return optionalEmail(raw, field) ?: throw ValidationException("$field is required.")
    }

    fun requireOneOf(raw: String?, allowed: Set<String>, field: String): String {
        val value = raw?.trim()?.lowercase().orEmpty()
        if (value !in allowed) {
            throw ValidationException("$field must be one of: ${allowed.sorted().joinToString(", ")}.")
        }
        return value
    }

    fun requirePositive(value: Double, field: String): Double {
        if (!value.isFinite() || value <= 0.0) {
            throw ValidationException("$field must be greater than 0.")
        }
        return value
    }

    fun optionalNonNegative(value: Double?, field: String): Double? {
        if (value == null) return null
        if (!value.isFinite() || value < 0.0) {
            throw ValidationException("$field must be 0 or greater.")
        }
        return value
    }

    fun optionalDate(raw: String?, field: String): LocalDate? {
        if (raw.isNullOrBlank()) return null
        return try {
            LocalDate.parse(raw.trim())
        } catch (_: Exception) {
            throw ValidationException("$field must be formatted as YYYY-MM-DD.")
        }
    }

    fun optionalCountryCode(raw: String?): String? {
        if (raw.isNullOrBlank()) return null
        val value = raw.trim().uppercase()
        if (!countryCodeRegex.matches(value)) {
            throw ValidationException("countryCode must be a 2-letter ISO code (e.g. US, IN).")
        }
        return value
    }

    fun requireCurrency(raw: String?): String {
        val value = raw?.trim()?.uppercase().orEmpty()
        if (!currencyRegex.matches(value)) {
            throw ValidationException("currency must be a 3-letter ISO code (e.g. USD, INR).")
        }
        return value
    }

    fun optionalFitRating(rating: Int?): Int? {
        if (rating == null) return null
        if (rating !in 1..5) throw ValidationException("fitRating must be between 1 and 5.")
        return rating
    }
}
