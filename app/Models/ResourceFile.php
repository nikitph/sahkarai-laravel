<?php

namespace App\Models;

use Database\Factories\ResourceFileFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * A downloadable PDF on the public /resources page.
 *
 * @property int $id
 * @property string $slug
 * @property string $title
 * @property string|null $description
 * @property string $file_path
 * @property string $original_filename
 * @property int $size_bytes
 * @property string|null $cover_path
 * @property Carbon|null $published_at
 * @property int|null $uploaded_by_user_id
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class ResourceFile extends Model
{
    /** @use HasFactory<ResourceFileFactory> */
    use HasFactory;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['published_at' => 'datetime', 'size_bytes' => 'integer'];
    }

    public function isPublished(): bool
    {
        return $this->published_at !== null && $this->published_at->isPast();
    }

    /** The filename visitors receive: the title, not the uploaded name. */
    public function downloadName(): string
    {
        return (Str::slug($this->title) ?: 'sahkarai-resource').'.pdf';
    }

    /**
     * @param  Builder<ResourceFile>  $query
     * @return Builder<ResourceFile>
     */
    public function scopePublished(Builder $query): Builder
    {
        return $query->whereNotNull('published_at')->where('published_at', '<=', now());
    }

    /** @return HasMany<ResourceDownload, $this> */
    public function downloads(): HasMany
    {
        return $this->hasMany(ResourceDownload::class, 'resource_file_id');
    }

    /** @return BelongsTo<User, $this> */
    public function uploadedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by_user_id');
    }
}
