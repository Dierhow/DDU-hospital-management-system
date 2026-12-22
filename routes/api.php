<?php

use App\Http\Controllers\AccountantBillController;
use App\Http\Controllers\AccountantController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ConsultationController;
use App\Http\Controllers\DoctorLabController;
use App\Http\Controllers\DoctorMedicalRecordController;
use App\Http\Controllers\DoctorPrescriptionController;
use App\Http\Controllers\DoctorQueueController;
use App\Http\Controllers\LabBillingController;
use App\Http\Controllers\LabController;
use App\Http\Controllers\LabTestController;
use App\Http\Controllers\MedicineController;
use App\Http\Controllers\NurseController;
use App\Http\Controllers\PatientController;
use App\Http\Controllers\PharmacyController;
use App\Http\Controllers\PharmacyPrescriptionController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ReceptionController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\StaffController;
use App\Http\Middleware\RoleMiddleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Public
Route::get('/registration-status', [AuthController::class, 'registrationStatus']);
Route::post('/register-admin', [AuthController::class, 'registerAdmin'])
    ->middleware('throttle:5,1');
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:10,1');

// Any signed-in user
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', fn (Request $request) => $request->user());
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::put('/profile', [ProfileController::class, 'update']);
    Route::put('/profile/password', [ProfileController::class, 'password']);

    // Administrator
    Route::middleware(RoleMiddleware::class . ':admin')
        ->prefix('admin')
        ->group(function () {
            Route::get('/summary', [AdminController::class, 'summary']);
            Route::get('/departments', [AdminController::class, 'departments']);
            Route::get('/reports', [ReportController::class, 'index']);

            Route::get('/staff', [AdminController::class, 'staff']);
            Route::post('/staff', [StaffController::class, 'store']);
            Route::put('/staff/{user}', [StaffController::class, 'update']);
            Route::delete('/staff/{user}', [StaffController::class, 'destroy']);
            Route::patch('/staff/{user}/status', [AdminController::class, 'setStatus']);
        });

    // Receptionist
    Route::middleware(RoleMiddleware::class . ':receptionist')
        ->prefix('reception')
        ->group(function () {
            Route::get('/summary', [ReceptionController::class, 'summary']);
            Route::get('/departments', [ReceptionController::class, 'departments']);
            Route::get('/doctors', [ReceptionController::class, 'doctors']);
            Route::get('/visits', [ReceptionController::class, 'visits']);
            Route::post('/emergencies', [ReceptionController::class, 'emergency']);

            Route::get('/patients', [PatientController::class, 'index']);
            Route::post('/patients', [PatientController::class, 'store']);
            Route::put('/patients/{patient}', [PatientController::class, 'update']);
            Route::delete('/patients/{patient}', [PatientController::class, 'destroy']);
            Route::post('/patients/{patient}/arrival', [PatientController::class, 'arrival']);

            Route::get('/appointments', [AppointmentController::class, 'index']);
            Route::post('/appointments', [AppointmentController::class, 'store']);
            Route::put('/appointments/{appointment}', [AppointmentController::class, 'update'])->whereNumber('appointment');
            Route::patch('/appointments/{appointment}/arrive', [AppointmentController::class, 'arrive'])->whereNumber('appointment');
            Route::patch('/appointments/{appointment}/cancel', [AppointmentController::class, 'cancel'])->whereNumber('appointment');
        });

    // Nurse
    Route::middleware(RoleMiddleware::class . ':nurse')
        ->prefix('nurse')
        ->group(function () {
            Route::get('/summary', [NurseController::class, 'summary']);
            Route::get('/visits', [NurseController::class, 'visits']);
            Route::post('/visits/{visit}/triage', [NurseController::class, 'triage']);
            Route::post('/visits/{visit}/notes', [NurseController::class, 'note']);
            Route::post('/visits/{visit}/escalate', [NurseController::class, 'escalate']);
        });

    // Doctor
    Route::middleware(RoleMiddleware::class . ':doctor')
        ->prefix('doctor')
        ->group(function () {
            Route::get('/summary', [DoctorQueueController::class, 'summary']);
            Route::get('/appointments', [DoctorQueueController::class, 'appointments']);
            Route::post('/appointments/{appointment}/view', [DoctorQueueController::class, 'viewAppointment'])->whereNumber('appointment');
            Route::get('/queue', [DoctorQueueController::class, 'queue']);
            Route::post('/queue/{visit}/call', [DoctorQueueController::class, 'call']);
            Route::get('/notifications', [DoctorQueueController::class, 'notifications']);

            Route::get('/lab-tests', [ConsultationController::class, 'labTests']);
            Route::get('/departments', [ConsultationController::class, 'departments']);

            Route::get('/consultations', [ConsultationController::class, 'index']);
            Route::get('/consultations/{consultation}', [ConsultationController::class, 'show']);
            Route::put('/consultations/{consultation}', [ConsultationController::class, 'update']);
            // Correct prescriptions rejected by the pharmacy.
            Route::put('/consultations/{consultation}/prescriptions', [ConsultationController::class, 'revisePrescriptions']);
            Route::post('/consultations/{consultation}/resume', [ConsultationController::class, 'resume']);

            Route::get('/lab-requests', [DoctorLabController::class, 'index']);
            Route::post('/lab-requests/{labRequest}/review', [DoctorLabController::class, 'review']);
            Route::post('/lab-requests/{labRequest}/prescriptions', [DoctorPrescriptionController::class, 'storeFromLab']);
            Route::get('/prescriptions', [DoctorPrescriptionController::class, 'index']);
            Route::get('/medical-records', [DoctorMedicalRecordController::class, 'index']);
            Route::get('/medical-records/{patient}', [DoctorMedicalRecordController::class, 'show']);
        });

    // Laboratory
    Route::middleware(RoleMiddleware::class . ':laboratory')
        ->prefix('lab')
        ->group(function () {
            Route::get('/notifications', [LabController::class, 'notifications']);
            Route::get('/summary', [LabController::class, 'summary']);
            Route::get('/requests', [LabController::class, 'requests']);
            Route::get('/critical', [LabController::class, 'critical']);
            Route::post('/requests/{labRequest}/collect', [LabController::class, 'collect']);
            Route::post('/requests/{labRequest}/reject', [LabController::class, 'reject']);
            Route::post('/requests/{labRequest}/result', [LabController::class, 'enterResult']);
            Route::post('/requests/{labRequest}/verify', [LabController::class, 'verify']);
            Route::post('/requests/{labRequest}/communicate', [LabController::class, 'communicate']);

            // NEW: price list, and billing the tests through the accountant
            Route::get('/tests', [LabTestController::class, 'index']);
            Route::put('/tests/{labTest}', [LabTestController::class, 'update']);

            Route::get('/billing', [LabBillingController::class, 'index']);
            Route::get('/billing/{consultation}', [LabBillingController::class, 'show']);
            Route::post('/billing/{consultation}/bill', [LabBillingController::class, 'sendBill']);

        });

    // Pharmacist
    Route::middleware(RoleMiddleware::class . ':pharmacist')
        ->prefix('pharmacy')
        ->group(function () {
            Route::get('/summary', [PharmacyController::class, 'summary']);
            Route::get('/notifications', [PharmacyController::class, 'notifications']);

            Route::get('/prescriptions', [PharmacyPrescriptionController::class, 'index']);
            Route::get('/prescriptions/{consultation}', [PharmacyPrescriptionController::class, 'show']);
            Route::post('/prescriptions/{consultation}/bill', [PharmacyPrescriptionController::class, 'sendBill']);
            Route::post('/prescriptions/{consultation}/reject', [PharmacyPrescriptionController::class, 'reject']);
            Route::post('/prescriptions/{consultation}/dispense', [PharmacyPrescriptionController::class, 'dispense']);

            Route::get('/medicines', [MedicineController::class, 'index']);
            Route::post('/medicines', [MedicineController::class, 'store']);
            Route::put('/medicines/{medicine}', [MedicineController::class, 'update']);
            Route::delete('/medicines/{medicine}', [MedicineController::class, 'destroy']);

        });

    // Accountant
    Route::middleware(RoleMiddleware::class . ':accountant')
        ->prefix('accountant')
        ->group(function () {
            // NEW: dashboard and financial summary
            Route::get('/summary', [AccountantController::class, 'summary']);
            Route::get('/financials', [AccountantController::class, 'financials']);

            Route::get('/bills', [AccountantBillController::class, 'index']);
            Route::get('/bills/{bill}', [AccountantBillController::class, 'show']);
            Route::post('/bills/{bill}/verify', [AccountantBillController::class, 'verify']);
            Route::post('/bills/{bill}/reject', [AccountantBillController::class, 'reject']);
        });
});
