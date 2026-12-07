<?php

namespace App\Actions\Resources;

use App\Models\ResourceDownload;
use App\Models\ResourceFile;
use App\Models\ResourceLead;

class RecordResourceDownload
{
    public function handle(ResourceFile $resource, ResourceLead $lead): ResourceDownload
    {
        return ResourceDownload::create([
            'resource_file_id' => $resource->getKey(),
            'resource_lead_id' => $lead->getKey(),
        ]);
    }
}
