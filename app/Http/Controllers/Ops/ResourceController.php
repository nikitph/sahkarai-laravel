<?php

namespace App\Http\Controllers\Ops;

use App\Actions\Resources\DeleteResource;
use App\Actions\Resources\StoreResource;
use App\Http\Controllers\Controller;
use App\Http\Requests\Resources\StoreResourceRequest;
use App\Http\Requests\Resources\UpdateResourceRequest;
use App\Models\ResourceFile;
use App\Support\Audit\Audit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ResourceController extends Controller
{
    public function index(): Response
    {
        Gate::authorize('manage', ResourceFile::class);

        return Inertia::render('ops/resources', [
            'resources' => ResourceFile::query()
                ->withCount('downloads')
                ->latest()
                ->get()
                ->map(fn (ResourceFile $resource): array => [
                    'id' => $resource->id,
                    'slug' => $resource->slug,
                    'title' => $resource->title,
                    'description' => $resource->description,
                    'original_filename' => $resource->original_filename,
                    'size_bytes' => $resource->size_bytes,
                    'has_cover' => $resource->cover_path !== null,
                    'published' => $resource->isPublished(),
                    'downloads_count' => (int) $resource->getAttribute('downloads_count'),
                    'created_at' => $resource->created_at->toISOString(),
                ]),
        ]);
    }

    public function store(StoreResourceRequest $request, StoreResource $store): RedirectResponse
    {
        /** @var UploadedFile $file */
        $file = $request->file('file');
        $cover = $request->file('cover');

        $resource = $store->handle(
            $request->user(),
            [
                'title' => $request->string('title')->toString(),
                'description' => $request->input('description'),
                'publish' => $request->boolean('publish'),
            ],
            $file,
            $cover instanceof UploadedFile ? $cover : null,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => "\"{$resource->title}\" uploaded."]);

        return back();
    }

    public function update(UpdateResourceRequest $request, ResourceFile $resource, Audit $audit): RedirectResponse
    {
        $validated = $request->validated();
        $changes = collect($validated)->only(['title', 'description'])->all();

        if (array_key_exists('published', $validated)) {
            $changes['published_at'] = $validated['published']
                ? ($resource->isPublished() ? $resource->published_at : now())
                : null;
        }

        $resource->update($changes);
        $audit->record('resource.updated', $resource, ['fields' => array_keys($changes)]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Resource updated.']);

        return back();
    }

    public function destroy(Request $request, ResourceFile $resource, DeleteResource $delete): RedirectResponse
    {
        Gate::authorize('manage', ResourceFile::class);
        $delete->handle($request->user(), $resource);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Resource deleted.']);

        return back();
    }
}
