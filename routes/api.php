<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\NurseController;
use App\Http\Controllers\PatientController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ReceptionController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\StaffController;
use App\Http\Middleware\RoleMiddleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// ---------- Public ----------
Route::get('/registration-status', [AuthController::class, 'registrationStatus']);

Route::post('/register-admin', [AuthController::class, 'registerAdmin'])
    ->middleware('throttle:5,1');

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:10,1');

// ---------- Any signed-in user ----------
Route::middleware('auth:sanctum')->group(function () {

    Route::get('/user', fn (Request $request) => $request->user());
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::put('/profile', [ProfileController::class, 'update']);
    Route::put('/profile/password', [ProfileController::class, 'password']);

    // ---------- Administrator only ----------
    Route::middleware(RoleMiddleware::class . ':admin')
        ->prefix('admin')
        ->group(function () {

            Route::get('/summary', [AdminController::class, 'summary']);
            Route::get('/reports', [ReportController::class, 'index']);

            Route::get('/staff', [AdminController::class, 'staff']);
            Route::post('/staff', [StaffController::class, 'store']);
            Route::put('/staff/{user}', [StaffController::class, 'update']);
            Route::delete('/staff/{user}', [StaffController::class, 'destroy']);
            Route::patch('/staff/{user}/status', [AdminController::class, 'setStatus']);

        });

    // ---------- Receptionist only ----------
    Route::middleware(RoleMiddleware::class . ':receptionist')
        ->prefix('reception')
        ->group(function () {

            Route::get('/summary', [ReceptionController::class, 'summary']);
            Route::get('/doctors', [ReceptionController::class, 'doctors']);
            Route::get('/visits', [ReceptionController::class, 'visits']);
            Route::post('/emergencies', [ReceptionController::class, 'emergency']);

            Route::get('/patients', [PatientController::class, 'index']);
            Route::post('/patients', [PatientController::class, 'store']);
            Route::put('/patients/{patient}', [PatientController::class, 'update']);
            Route::post('/patients/{patient}/arrival', [PatientController::class, 'arrival']);

            Route::get('/appointments', [AppointmentController::class, 'index']);
            Route::post('/appointments', [AppointmentController::class, 'store']);
            Route::patch('/appointments/{appointment}/arrive', [AppointmentController::class, 'arrive']);
            Route::patch('/appointments/{appointment}/cancel', [AppointmentController::class, 'cancel']);

        });

    // ---------- Nurse only ----------
    Route::middleware(RoleMiddleware::class . ':nurse')
        ->prefix('nurse')
        ->group(function () {

            Route::get('/summary', [NurseController::class, 'summary']);
            Route::get('/visits', [NurseController::class, 'visits']);

            Route::post('/visits/{visit}/triage', [NurseController::class, 'triage']);
            Route::post('/visits/{visit}/notes', [NurseController::class, 'note']);
            Route::post('/visits/{visit}/escalate', [NurseController::class, 'escalate']);

        });

});
