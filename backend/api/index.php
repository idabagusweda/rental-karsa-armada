<?php

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

require __DIR__.'/../vendor/autoload.php';

$req = Request::capture();

// vercel-php reports the full requested path as SCRIPT_NAME, so Laravel
// treats the entire path as the base URL and no route matches. Rebuild the
// request with a root script name so path info comes from REQUEST_URI.
$req = Request::create(
    $req->getUri(),
    $req->method(),
    $req->query->all(),
    $req->cookies->all(),
    $req->files->all(),
    array_merge($req->server->all(), [
        'SCRIPT_NAME' => '/index.php',
        'PHP_SELF' => '/index.php',
    ]),
    $req->getContent()
);

$app = require_once __DIR__.'/../bootstrap/app.php';

$app->make(Kernel::class)->bootstrap();

$app->handleRequest($req);
