<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\GoogleAuthController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\RentalController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\VehicleController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\AddonController;

use App\Http\Controllers\Api\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\Admin\VehicleController as AdminVehicleController;
use App\Http\Controllers\Api\Admin\PaymentController as AdminPaymentController;
use App\Http\Controllers\Api\Admin\RentalController as AdminRentalController;
use App\Http\Controllers\Api\Admin\ReturnController as AdminReturnController;
use App\Http\Controllers\Api\Admin\AddonController as AdminAddonController;

use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PasswordResetController;

use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:register');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('/google/exchange', [GoogleAuthController::class, 'exchange'])->middleware('throttle:10,1');

    // Password reset. Both endpoints answer identically for unknown emails so
    // they cannot be used to enumerate accounts.
    Route::post('/password/forgot', [PasswordResetController::class, 'sendLink'])->middleware('throttle:password-reset');
    Route::post('/password/reset', [PasswordResetController::class, 'reset'])->middleware('throttle:password-reset');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

Route::get('/categories', [CategoryController::class, 'index']);

Route::get('/reviews', [ReviewController::class, 'index']);
Route::get('/addons', [AddonController::class, 'index']);

Route::get('/vehicles/{vehicle}/booked-dates', [VehicleController::class, 'bookedDates']);
Route::get('/vehicles/{vehicle}', [VehicleController::class, 'show']);
Route::get('/vehicles', [VehicleController::class, 'index']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/rentals', [RentalController::class, 'index']);
    Route::get('/rentals/{rental}', [RentalController::class, 'show']);
    Route::get('/rentals/{rental}/invoice', [InvoiceController::class, 'show']);

    // POST /api/rentals/checkout tetap dipertahankan sebagai alias kompatibilitas.
    // Path kanonik adalah POST /api/rentals.
    Route::post('/rentals/checkout', [RentalController::class, 'store']);
    Route::post('/rentals', [RentalController::class, 'store']);

    Route::put('/rentals/{rental}/cancel', [RentalController::class, 'cancel']);

    Route::post('/payments', [PaymentController::class, 'store'])->middleware('throttle:payment-submit');
    Route::get('/payments/{payment}/proof', [PaymentController::class, 'proof']);

    Route::post('/reviews', [ReviewController::class, 'store'])->middleware('throttle:review-submit');

    Route::get('/notifications/unread-count', [NotificationController::class,'unreadCount',]);

    Route::get('/notifications', [NotificationController::class,'index',]);

    Route::delete('/notifications', [NotificationController::class,'destroyAll',]);

    Route::patch('/notifications/read-all', [NotificationController::class,'markAllAsRead',]);

    Route::get('/notifications/{id}', [NotificationController::class,'show',]);

    Route::patch('/notifications/{id}/read', [NotificationController::class,'markAsRead',]);

    Route::delete('/notifications/{id}', [NotificationController::class,'destroy',]);
});


Route::middleware(['auth:sanctum', 'is_admin'])->prefix('admin')->group(function () {
    Route::apiResource('categories', AdminCategoryController::class)->except(['show']);
    Route::apiResource('addons', AdminAddonController::class)->except(['show']);
    Route::patch('/addons/{addon}/status', [AdminAddonController::class, 'updateStatus']);

    Route::post('/vehicles', [AdminVehicleController::class, 'store']);
    Route::post('/vehicles/{vehicle}', [AdminVehicleController::class, 'update']);
    Route::put('/vehicles/{vehicle}', [AdminVehicleController::class, 'update']);
    Route::delete('/vehicles/{vehicle}', [AdminVehicleController::class, 'destroy']);

    Route::get('/payments', [AdminPaymentController::class, 'index']);
    Route::put('/payments/{payment}/verify', [AdminPaymentController::class, 'verify']);
    Route::put('/payments/{payment}/reject', [AdminPaymentController::class, 'reject']);

    Route::get('/rentals', [AdminRentalController::class, 'index']);
    Route::get('/rentals/{rental}', [AdminRentalController::class, 'show']);
    Route::put('/rentals/{rental}/handover', [AdminRentalController::class, 'handover']);

    Route::get('/returns', [AdminReturnController::class, 'index']);
    Route::post('/returns', [AdminReturnController::class, 'store']);
});
