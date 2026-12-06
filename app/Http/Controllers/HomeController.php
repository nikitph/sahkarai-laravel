<?php

namespace App\Http\Controllers;

use App\Services\Archive\PublicNewsFeed;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __invoke(PublicNewsFeed $news): Response
    {
        return Inertia::render('welcome', [
            'news' => $news->channels(),
        ]);
    }
}
