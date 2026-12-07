<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $resource_file_id
 * @property int $resource_lead_id
 * @property Carbon $created_at
 */
class ResourceDownload extends Model
{
    public const UPDATED_AT = null;

    protected $guarded = [];

    /** @return BelongsTo<ResourceFile, $this> */
    public function resource(): BelongsTo
    {
        return $this->belongsTo(ResourceFile::class, 'resource_file_id');
    }

    /** @return BelongsTo<ResourceLead, $this> */
    public function lead(): BelongsTo
    {
        return $this->belongsTo(ResourceLead::class, 'resource_lead_id');
    }
}
