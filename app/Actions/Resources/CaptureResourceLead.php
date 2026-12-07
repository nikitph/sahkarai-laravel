<?php

namespace App\Actions\Resources;

use App\Models\ResourceLead;

class CaptureResourceLead
{
    /**
     * One lead per email address; a returning visitor's latest name and phone
     * replace the earlier ones.
     *
     * @param  array{name: string, email: string, phone: string}  $details
     */
    public function handle(array $details): ResourceLead
    {
        return ResourceLead::query()->updateOrCreate(
            ['email' => $details['email']],
            ['name' => $details['name'], 'phone' => $details['phone']],
        );
    }
}
