<?php

namespace App\Http\Controllers\Resources;

use App\Actions\Resources\CaptureResourceLead;
use App\Http\Controllers\Controller;
use App\Http\Requests\Resources\StoreResourceLeadRequest;
use App\Support\Resources\LeadCookie;
use Illuminate\Http\RedirectResponse;

class ResourceLeadController extends Controller
{
    public function store(StoreResourceLeadRequest $request, CaptureResourceLead $capture, LeadCookie $leads): RedirectResponse
    {
        /** @var array{name: string, email: string, phone: string} $details */
        $details = $request->validated();
        $leads->remember($capture->handle($details));

        return back();
    }

    /** "Not you?": the browser forgets the lead; the stored record is untouched. */
    public function destroy(LeadCookie $leads): RedirectResponse
    {
        $leads->forget();

        return back();
    }
}
