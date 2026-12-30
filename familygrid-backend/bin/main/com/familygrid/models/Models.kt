package com.familygrid.models

import kotlinx.serialization.Serializable

@Serializable
data class HealthResponse(
    val status: String,
    val service: String,
    val database: String,
    val sslMode: String,
    val message: String,
    val timestamp: String
)

@Serializable
data class ErrorResponse(
    val error: String
)

@Serializable
data class DeleteResponse(
    val deleted: Boolean,
    val id: String
)

// 1. Users (never exposes password_hash)
@Serializable
data class UserSummary(
    val id: String,
    val email: String,
    val fullName: String,
    val isActive: Boolean,
    val createdAt: String,
    val updatedAt: String
)

@Serializable
data class CreateUserRequest(
    val email: String,
    val fullName: String,
    val passwordHash: String
)

// 2. Family Members
@Serializable
data class FamilyMember(
    val id: String,
    val userId: String,
    val fullName: String,
    val relationship: String,
    val gender: String? = null,
    val birthDate: String? = null,
    val email: String? = null,
    val createdAt: String? = null,
    val updatedAt: String? = null
)

@Serializable
data class CreateMemberRequest(
    val userId: String,
    val fullName: String,
    val relationship: String = "member",
    val gender: String? = null,
    val birthDate: String? = null,
    val email: String? = null
)

@Serializable
data class UpdateMemberRequest(
    val fullName: String,
    val relationship: String = "member",
    val gender: String? = null,
    val birthDate: String? = null,
    val email: String? = null
)

@Serializable
data class MembersResponse(
    val source: String,
    val members: List<FamilyMember>
)

// 3. Measurements
@Serializable
data class Measurement(
    val id: String,
    val familyMemberId: String,
    val category: String,
    val measurementType: String,
    val value: Double,
    val unit: String,
    val measuredAt: String,
    val source: String,
    val notes: String? = null,
    val createdAt: String,
    val updatedAt: String
)

@Serializable
data class CreateMeasurementRequest(
    val familyMemberId: String,
    val category: String,
    val measurementType: String,
    val value: Double,
    val unit: String,
    val source: String = "manual",
    val notes: String? = null
)

@Serializable
data class UpdateMeasurementRequest(
    val category: String,
    val measurementType: String,
    val value: Double,
    val unit: String,
    val source: String = "manual",
    val notes: String? = null
)

// 4. Brands
@Serializable
data class Brand(
    val id: String,
    val name: String,
    val category: String,
    val countryCode: String? = null,
    val websiteUrl: String? = null,
    val createdAt: String,
    val updatedAt: String
)

@Serializable
data class CreateBrandRequest(
    val name: String,
    val category: String = "general",
    val countryCode: String? = null,
    val websiteUrl: String? = null
)

@Serializable
data class UpdateBrandRequest(
    val name: String,
    val category: String = "general",
    val countryCode: String? = null,
    val websiteUrl: String? = null
)

// 5. Sizes
@Serializable
data class SavedSize(
    val id: String,
    val familyMemberId: String,
    val brandId: String,
    val category: String,
    val sizeLabel: String,
    val fitPreference: String,
    val confidence: String,
    val notes: String? = null,
    val createdAt: String,
    val updatedAt: String
)

@Serializable
data class CreateSizeRequest(
    val familyMemberId: String,
    val brandId: String,
    val category: String,
    val sizeLabel: String,
    val fitPreference: String = "regular",
    val confidence: String = "verified",
    val notes: String? = null
)

@Serializable
data class UpdateSizeRequest(
    val brandId: String,
    val category: String,
    val sizeLabel: String,
    val fitPreference: String = "regular",
    val confidence: String = "verified",
    val notes: String? = null
)

// 6. Purchases
@Serializable
data class Purchase(
    val id: String,
    val familyMemberId: String,
    val brandId: String? = null,
    val itemName: String,
    val category: String,
    val sizeLabel: String? = null,
    val price: Double? = null,
    val currency: String = "USD",
    val purchasedAt: String,
    val storeName: String? = null,
    val fitRating: Int? = null,
    val status: String = "kept",
    val notes: String? = null,
    val createdAt: String,
    val updatedAt: String
)

@Serializable
data class CreatePurchaseRequest(
    val familyMemberId: String,
    val brandId: String? = null,
    val itemName: String,
    val category: String,
    val sizeLabel: String? = null,
    val price: Double? = null,
    val currency: String = "USD",
    val purchasedAt: String? = null,
    val storeName: String? = null,
    val fitRating: Int? = null,
    val status: String = "kept",
    val notes: String? = null
)

@Serializable
data class UpdatePurchaseRequest(
    val brandId: String? = null,
    val itemName: String,
    val category: String,
    val sizeLabel: String? = null,
    val price: Double? = null,
    val currency: String = "USD",
    val purchasedAt: String? = null,
    val storeName: String? = null,
    val fitRating: Int? = null,
    val status: String = "kept",
    val notes: String? = null
)

// 7. Notes
@Serializable
data class NoteItem(
    val id: String,
    val userId: String,
    val familyMemberId: String? = null,
    val brandId: String? = null,
    val purchaseId: String? = null,
    val title: String? = null,
    val content: String,
    val createdAt: String,
    val updatedAt: String
)

@Serializable
data class CreateNoteRequest(
    val userId: String,
    val familyMemberId: String? = null,
    val brandId: String? = null,
    val purchaseId: String? = null,
    val title: String? = null,
    val content: String
)

@Serializable
data class UpdateNoteRequest(
    val familyMemberId: String? = null,
    val brandId: String? = null,
    val purchaseId: String? = null,
    val title: String? = null,
    val content: String
)

// 8. Global Search
@Serializable
data class SearchResponse(
    val query: String,
    val type: String,
    val members: List<FamilyMember> = emptyList(),
    val brands: List<Brand> = emptyList(),
    val sizes: List<SavedSize> = emptyList(),
    val purchases: List<Purchase> = emptyList()
)
