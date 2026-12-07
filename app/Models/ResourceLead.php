<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * A visitor who gave their name, email and phone to download a resource.
 *
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string $phone
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class ResourceLead extends Model
{
    protected $guarded = [];

    /** @return HasMany<ResourceDownload, $this> */
    public function downloads(): HasMany
    {
        return $this->hasMany(ResourceDownload::class);
    }
}
