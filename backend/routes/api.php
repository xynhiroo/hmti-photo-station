<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\PhotoController;
use App\Http\Controllers\GoogleDriveController;

// Public & Kiosk Photobooth API Endpoints
Route::get('/photos', [PhotoController::class, 'index']);
Route::post('/photos/upload', [PhotoController::class, 'upload']);
Route::delete('/photos/{id}', [PhotoController::class, 'destroy']);
Route::post('/photos/{id}/share', [PhotoController::class, 'generateShareLink']);
Route::get('/shared/{token}', [PhotoController::class, 'getSharedPhoto']);

// Print Queue & Emergency Reprint (Hot Folder Bridge)
Route::post('/photos/print-queue', [PhotoController::class, 'queuePrint']);
Route::post('/photos/reprint-last', [PhotoController::class, 'reprintLast']);

// Watch-Folder Tethering (DSLR/Mirrorless Incoming Photos)
Route::get('/incoming-photos', [PhotoController::class, 'incomingPhotos']);
Route::get('/incoming-photos/{filename}', [PhotoController::class, 'serveIncomingPhoto'])->where('filename', '.*');

// Google Drive OAuth & Session Upload Status
Route::get('/drive/status', [GoogleDriveController::class, 'status']);
Route::get('/drive/auth', [GoogleDriveController::class, 'auth']);
Route::get('/drive/callback', [GoogleDriveController::class, 'callback']);
Route::post('/drive/disconnect', [GoogleDriveController::class, 'disconnect']);
