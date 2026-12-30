package com.familygrid.models

import kotlinx.serialization.Serializable

@Serializable
data class HealthResponse(
    val status: String,
    val service: String,
    val database: String,
    val message: String,
    val timestamp: String
)

@Serializable
data class FamilyMember(
    val id: Int,
    val fullName: String,
    val role: String,
    val email: String? = null
)

@Serializable
data class CreateMemberRequest(
    val fullName: String,
    val role: String = "Member",
    val email: String? = null
)

@Serializable
data class MembersResponse(
    val source: String,
    val members: List<FamilyMember>
)

@Serializable
data class FamilyEvent(
    val id: Int,
    val title: String,
    val eventDate: String,
    val location: String? = null,
    val notes: String? = null
)

@Serializable
data class EventsResponse(
    val source: String,
    val events: List<FamilyEvent>
)

@Serializable
data class ErrorResponse(
    val error: String
)
