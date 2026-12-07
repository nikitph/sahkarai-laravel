<?php

namespace App\Actions\Resources;

use App\Models\ResourceFile;
use App\Models\User;
use App\Support\Audit\Audit;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class DeleteResource
{
    public function __construct(private readonly Audit $audit) {}

    public function handle(User $admin, ResourceFile $resource): void
    {
        $paths = array_filter([$resource->file_path, $resource->cover_path]);

        DB::transaction(function () use ($admin, $resource): void {
            $this->audit->recordAs($admin, 'resource.deleted', $resource, ['title' => $resource->title]);
            $resource->delete();
        });

        Storage::disk(config('sahkarai.storage_disk'))->delete($paths);
    }
}
