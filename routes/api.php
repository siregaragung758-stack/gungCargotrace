<?php

use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CarrierController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ExceptionController;
use App\Http\Controllers\Api\LocationController;
use App\Http\Controllers\Api\LookupController;
use App\Http\Controllers\Api\MapController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ShipmentController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| CargoTrace REST API
|--------------------------------------------------------------------------
| JSON API consumed by the SPA. Every route returns JSON, uses proper
| status codes and enforces authorization on the server side.
*/

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/v1/login', [AuthController::class, 'login']);
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Reference data + external integration
    Route::get('/meta', [LookupController::class, 'meta']);
    Route::get('/lookups', [LookupController::class, 'lookups']);
    Route::get('/weather', [LookupController::class, 'weather']);

    // Read-only analytics (scoped per role)
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
    Route::get('/map', [MapController::class, 'index']);

    // Shipments: read
    Route::get('/shipments', [ShipmentController::class, 'index']);
    Route::get('/shipments/{shipment}', [ShipmentController::class, 'show']);
    Route::get('/shipments/{shipment}/tracking', [ShipmentController::class, 'tracking']);
    Route::get('/shipments/{shipment}/exceptions', [ShipmentController::class, 'exceptions']);

    Route::get('/exceptions', [ExceptionController::class, 'index']);
    Route::get('/carriers', [CarrierController::class, 'index']);
    Route::get('/locations', [LocationController::class, 'index']);

    // Notifications (own)
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead']);

    // Staff operations
    Route::middleware('role:admin,operator')->group(function () {
        Route::post('/shipments', [ShipmentController::class, 'store']);
        Route::match(['put', 'patch'], '/shipments/{shipment}', [ShipmentController::class, 'update']);
        Route::delete('/shipments/{shipment}', [ShipmentController::class, 'destroy']);
        Route::post('/shipments/{shipment}/tracking', [ShipmentController::class, 'storeTracking']);
        Route::post('/shipments/{shipment}/exceptions', [ShipmentController::class, 'storeException']);
        Route::patch('/exceptions/{exception}', [ExceptionController::class, 'update']);
    });

    // Administrator operations
    Route::middleware('role:admin')->group(function () {
        Route::post('/carriers', [CarrierController::class, 'store']);
        Route::match(['put', 'patch'], '/carriers/{carrier}', [CarrierController::class, 'update']);
        Route::delete('/carriers/{carrier}', [CarrierController::class, 'destroy']);

        Route::post('/locations', [LocationController::class, 'store']);
        Route::match(['put', 'patch'], '/locations/{location}', [LocationController::class, 'update']);
        Route::delete('/locations/{location}', [LocationController::class, 'destroy']);

        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::match(['put', 'patch'], '/users/{user}', [UserController::class, 'update']);
        Route::delete('/users/{user}', [UserController::class, 'destroy']);

        Route::get('/audit-logs', [AuditLogController::class, 'index']);
    });
});
