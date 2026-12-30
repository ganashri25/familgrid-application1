package com.familygrid.controllers

import com.familygrid.exceptions.ApiException
import com.familygrid.models.*
import com.familygrid.services.AuthService
import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import java.time.Instant

class AuthController(private val service: AuthService) {

    suspend fun signup(call: ApplicationCall) {
        val req = call.receive<SignupRequest>()
        call.respond(HttpStatusCode.Created, service.signup(req))
    }

    suspend fun login(call: ApplicationCall) {
        val req = call.receive<LoginRequest>()
        call.respond(service.login(req))
    }

    suspend fun logout(call: ApplicationCall) {
        val principal = call.principal<JWTPrincipal>()
            ?: throw ApiException(HttpStatusCode.Unauthorized, "Authentication required.")
        val jti = principal.payload.id
            ?: throw ApiException(HttpStatusCode.Unauthorized, "Token missing jti.")
        val expiresAt = principal.payload.expiresAt?.toInstant() ?: Instant.now().plusSeconds(3600)
        call.respond(service.logout(jti, expiresAt))
    }

    suspend fun me(call: ApplicationCall) {
        val principal = call.principal<JWTPrincipal>()
            ?: throw ApiException(HttpStatusCode.Unauthorized, "Authentication required.")
        val userId = principal.payload.subject
            ?: throw ApiException(HttpStatusCode.Unauthorized, "Invalid token subject.")
        call.respond(service.me(userId))
    }

    suspend fun forgotPassword(call: ApplicationCall) {
        val req = call.receive<ForgotPasswordRequest>()
        call.respond(service.forgotPassword(req))
    }

    suspend fun resetPassword(call: ApplicationCall) {
        val req = call.receive<ResetPasswordRequest>()
        call.respond(service.resetPassword(req))
    }
}
