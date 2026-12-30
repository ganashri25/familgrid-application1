package com.familygrid.exceptions

import io.ktor.http.*

open class ApiException(
    val status: HttpStatusCode,
    override val message: String
) : RuntimeException(message)

class ValidationException(message: String) :
    ApiException(HttpStatusCode.BadRequest, message)

class NotFoundException(message: String) :
    ApiException(HttpStatusCode.NotFound, message)

class ConflictException(message: String) :
    ApiException(HttpStatusCode.Conflict, message)

class DatabaseUnavailableException(
    message: String = "PostgreSQL is not connected. Set DB_URL, DB_USER, and DB_PASSWORD."
) : ApiException(HttpStatusCode.ServiceUnavailable, message)
