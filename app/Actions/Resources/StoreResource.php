<?php

namespace App\Actions\Resources;

use App\Models\ResourceFile;
use App\Models\User;
use App\Support\Audit\Audit;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class StoreResource
{
    public function __construct(private readonly Audit $audit) {}

    /** @param array{title: string, description?: string|null, publish?: bool} $attributes */
    public function handle(User $admin, array $attributes, UploadedFile $pdf, ?UploadedFile $cover = null): ResourceFile
    {
        $disk = Storage::disk(config('sahkarai.storage_disk'));
        $filePath = $disk->putFileAs('resources', $pdf, Str::uuid().'.pdf');
        $coverPath = $cover
            ? $disk->putFileAs('resources/covers', $cover, Str::uuid().'.'.$cover->extension())
            : null;

        if ($filePath === false || $coverPath === false) {
            throw new \RuntimeException('The resource file could not be stored.');
        }

        try {
            return DB::transaction(function () use ($admin, $attributes, $pdf, $filePath, $coverPath): ResourceFile {
                $resource = ResourceFile::create([
                    'slug' => $this->uniqueSlug($attributes['title']),
                    'title' => $attributes['title'],
                    'description' => $attributes['description'] ?? null,
                    'file_path' => $filePath,
                    'original_filename' => $pdf->getClientOriginalName(),
                    'size_bytes' => $pdf->getSize(),
                    'cover_path' => $coverPath,
                    'published_at' => ($attributes['publish'] ?? false) ? now() : null,
                    'uploaded_by_user_id' => $admin->getKey(),
                ]);
                $this->audit->recordAs($admin, 'resource.created', $resource, ['title' => $resource->title]);

                return $resource;
            });
        } catch (Throwable $exception) {
            $disk->delete(array_filter([$filePath, $coverPath]));

            throw $exception;
        }
    }

    private function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'resource';
        $slug = $base;

        for ($suffix = 2; ResourceFile::query()->where('slug', $slug)->exists(); $suffix++) {
            $slug = "{$base}-{$suffix}";
        }

        return $slug;
    }
}
