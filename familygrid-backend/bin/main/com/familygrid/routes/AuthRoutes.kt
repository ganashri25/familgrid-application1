package com.familygrid.routes

import com.familygrid.controllers.AuthController
import io.ktor.server.auth.*
import io.ktor.server.routing.*

fun Route.authRoutes(controller: AuthController) {
    route("/api/auth") {
        post("/signup") { controller.signup(call) }
        post("/login") { controller.login(call) }
        post("/forgot-password") { controller.forgotPassword(call) }
        post("/reset-password") { controller.resetPassword(call) }

        authenticate("auth-jwt") {
            post("/logout") { controller.logout(call) }
            get("/me") { controller.me(call) }
        }
    }
}
