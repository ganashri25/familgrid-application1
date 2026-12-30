package com.familygrid.controllers

import com.familygrid.models.*
import com.familygrid.services.FamilyGridService
import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.request.*
import io.ktor.server.response.*

class FamilyGridController(private val service: FamilyGridService) {

    suspend fun health(call: ApplicationCall) {
        call.respond(service.health())
    }

    // Users
    suspend fun listUsers(call: ApplicationCall) {
        call.respond(service.listUsers())
    }

    suspend fun createUser(call: ApplicationCall) {
        val req = call.receive<CreateUserRequest>()
        call.respond(HttpStatusCode.Created, service.createUser(req))
    }

    // Family Members
    suspend fun listMembers(call: ApplicationCall) {
        call.respond(service.listMembers())
    }

    suspend fun getMember(call: ApplicationCall) {
        call.respond(service.getMember(call.parameters["id"]))
    }

    suspend fun createMember(call: ApplicationCall) {
        val req = call.receive<CreateMemberRequest>()
        call.respond(HttpStatusCode.Created, service.createMember(req))
    }

    suspend fun updateMember(call: ApplicationCall) {
        val req = call.receive<UpdateMemberRequest>()
        call.respond(service.updateMember(call.parameters["id"], req))
    }

    suspend fun deleteMember(call: ApplicationCall) {
        call.respond(service.deleteMember(call.parameters["id"]))
    }

    // Measurements
    suspend fun listMeasurements(call: ApplicationCall) {
        call.respond(service.listMeasurements(call.request.queryParameters["memberId"]))
    }

    suspend fun createMeasurement(call: ApplicationCall) {
        val req = call.receive<CreateMeasurementRequest>()
        call.respond(HttpStatusCode.Created, service.createMeasurement(req))
    }

    suspend fun updateMeasurement(call: ApplicationCall) {
        val req = call.receive<UpdateMeasurementRequest>()
        call.respond(service.updateMeasurement(call.parameters["id"], req))
    }

    suspend fun deleteMeasurement(call: ApplicationCall) {
        call.respond(service.deleteMeasurement(call.parameters["id"]))
    }

    // Brands
    suspend fun listBrands(call: ApplicationCall) {
        call.respond(service.listBrands())
    }

    suspend fun createBrand(call: ApplicationCall) {
        val req = call.receive<CreateBrandRequest>()
        call.respond(HttpStatusCode.Created, service.createBrand(req))
    }

    suspend fun updateBrand(call: ApplicationCall) {
        val req = call.receive<UpdateBrandRequest>()
        call.respond(service.updateBrand(call.parameters["id"], req))
    }

    suspend fun deleteBrand(call: ApplicationCall) {
        call.respond(service.deleteBrand(call.parameters["id"]))
    }

    // Sizes
    suspend fun listSizes(call: ApplicationCall) {
        call.respond(service.listSizes(call.request.queryParameters["memberId"]))
    }

    suspend fun createSize(call: ApplicationCall) {
        val req = call.receive<CreateSizeRequest>()
        call.respond(HttpStatusCode.Created, service.createSize(req))
    }

    suspend fun updateSize(call: ApplicationCall) {
        val req = call.receive<UpdateSizeRequest>()
        call.respond(service.updateSize(call.parameters["id"], req))
    }

    suspend fun deleteSize(call: ApplicationCall) {
        call.respond(service.deleteSize(call.parameters["id"]))
    }

    // Purchases
    suspend fun listPurchases(call: ApplicationCall) {
        call.respond(service.listPurchases(call.request.queryParameters["memberId"]))
    }

    suspend fun createPurchase(call: ApplicationCall) {
        val req = call.receive<CreatePurchaseRequest>()
        call.respond(HttpStatusCode.Created, service.createPurchase(req))
    }

    suspend fun updatePurchase(call: ApplicationCall) {
        val req = call.receive<UpdatePurchaseRequest>()
        call.respond(service.updatePurchase(call.parameters["id"], req))
    }

    suspend fun deletePurchase(call: ApplicationCall) {
        call.respond(service.deletePurchase(call.parameters["id"]))
    }

    // Notes
    suspend fun listNotes(call: ApplicationCall) {
        call.respond(service.listNotes(call.request.queryParameters["memberId"]))
    }

    suspend fun createNote(call: ApplicationCall) {
        val req = call.receive<CreateNoteRequest>()
        call.respond(HttpStatusCode.Created, service.createNote(req))
    }

    suspend fun updateNote(call: ApplicationCall) {
        val req = call.receive<UpdateNoteRequest>()
        call.respond(service.updateNote(call.parameters["id"], req))
    }

    suspend fun deleteNote(call: ApplicationCall) {
        call.respond(service.deleteNote(call.parameters["id"]))
    }

    // Search
    suspend fun search(call: ApplicationCall) {
        val q = call.request.queryParameters["q"]
        val type = call.request.queryParameters["type"]
        call.respond(service.search(q, type))
    }
}
