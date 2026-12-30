package com.familygrid.routes

import com.familygrid.controllers.FamilyGridController
import io.ktor.server.routing.*

fun Route.apiRoutes(controller: FamilyGridController) {
    route("/api") {
        get("/health") { controller.health(call) }

        get("/search") { controller.search(call) }

        route("/users") {
            get { controller.listUsers(call) }
            post { controller.createUser(call) }
        }

        route("/members") {
            get { controller.listMembers(call) }
            post { controller.createMember(call) }
            get("/{id}") { controller.getMember(call) }
            put("/{id}") { controller.updateMember(call) }
            delete("/{id}") { controller.deleteMember(call) }
        }

        route("/measurements") {
            get { controller.listMeasurements(call) }
            post { controller.createMeasurement(call) }
            put("/{id}") { controller.updateMeasurement(call) }
            delete("/{id}") { controller.deleteMeasurement(call) }
        }

        route("/brands") {
            get { controller.listBrands(call) }
            post { controller.createBrand(call) }
            put("/{id}") { controller.updateBrand(call) }
            delete("/{id}") { controller.deleteBrand(call) }
        }

        route("/sizes") {
            get { controller.listSizes(call) }
            post { controller.createSize(call) }
            put("/{id}") { controller.updateSize(call) }
            delete("/{id}") { controller.deleteSize(call) }
        }

        route("/purchases") {
            get { controller.listPurchases(call) }
            post { controller.createPurchase(call) }
            put("/{id}") { controller.updatePurchase(call) }
            delete("/{id}") { controller.deletePurchase(call) }
        }

        route("/notes") {
            get { controller.listNotes(call) }
            post { controller.createNote(call) }
            put("/{id}") { controller.updateNote(call) }
            delete("/{id}") { controller.deleteNote(call) }
        }
    }
}
