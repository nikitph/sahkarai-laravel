<?php

namespace App\Http\Controllers\Resources;

use App\Actions\Resources\RecordResourceDownload;
use App\Http\Controllers\Controller;
use App\Models\ResourceFile;
use App\Support\Resources\LeadCookie;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ResourceController extends Controller
{
    public function index(Request $request, LeadCookie $leads): Response
    {
        Gate::authorize('viewAny', ResourceFile::class);
        $lead = $leads->resolve($request);

        return Inertia::render('resources/index', [
            'resources' => ResourceFile::query()
                ->published()
                ->latest('published_at')
                ->get()
                ->map(fn (ResourceFile $resource): array => [
                    'slug' => $resource->slug,
                    'title' => $resource->title,
                    'description' => $resource->description,
                    'size_bytes' => $resource->size_bytes,
                    'published_at' => $resource->published_at?->toDateString(),
                    'cover_url' => $resource->cover_path ? route('resources.cover', $resource) : null,
                    'download_url' => route('resources.download', $resource),
                ]),
            'lead' => $lead ? ['name' => $lead->name] : null,
        ]);
    }

    public function download(
        Request $request,
        ResourceFile $resource,
        LeadCookie $leads,
        RecordResourceDownload $record,
    ): StreamedResponse|RedirectResponse {
        Gate::authorize('download', $resource);

        $lead = $leads->resolve($request);
        if (! $lead) {
            // No details on file yet: send them back to the form for this PDF.
            return to_route('resources.index', ['download' => $resource->slug]);
        }

        $record->handle($resource, $lead);

        return Storage::disk(config('sahkarai.storage_disk'))
            ->download($resource->file_path, $resource->downloadName());
    }

    public function cover(ResourceFile $resource): StreamedResponse
    {
        Gate::authorize('download', $resource);
        abort_if($resource->cover_path === null, 404);

        return Storage::disk(config('sahkarai.storage_disk'))->response(
            $resource->cover_path,
            headers: ['Cache-Control' => 'public, max-age=86400'],
        );
    }
}
