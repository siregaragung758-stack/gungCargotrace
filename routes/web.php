<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
| The application is a single-page app served from one Blade shell. All
| data flows through the JSON REST API (routes/api.php). Client-side routing
| uses URL hashes, so only the root document needs to be served.
*/

Route::get('/', function () {
    return view('app');
});

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'app' => config('app.name'),
        'time' => now()->toIso8601String(),
    ]);
});
