<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Fallback route if public/storage symlink is missing on a fresh laptop setup
Route::get('/storage/photos/{filename}', function (string $filename) {
    $safeName = basename($filename);
    $path = storage_path('app/public/photos/' . $safeName);
    abort_unless(file_exists($path), 404);
    return response()->file($path);
});
