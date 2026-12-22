<?php

use Illuminate\Http\Request;

/**
 * Vercel serverless entry point for the Laravel API.
 *
 * Vercel executes this file for every request (see vercel.json routes) with
 * the repository as the working directory, so paths differ from the classic
 * public/index.php front controller.
 */
define('LARAVEL_START', microtime(true));

require __DIR__.'/../vendor/autoload.php';

$app = require_once __DIR__.'/../bootstrap/app.php';

$app->handleRequest(Request::capture());
