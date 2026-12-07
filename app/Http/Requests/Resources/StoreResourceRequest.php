<?php

namespace App\Http\Requests\Resources;

use App\Models\ResourceFile;
use Illuminate\Foundation\Http\FormRequest;

class StoreResourceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('manage', ResourceFile::class);
    }

    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:1000'],
            // Content-sniffed: the upload must actually be a PDF, up to 25 MB.
            'file' => ['required', 'file', 'mimes:pdf', 'mimetypes:application/pdf', 'max:25600'],
            'cover' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'publish' => ['boolean'],
        ];
    }
}
