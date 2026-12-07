<?php

namespace App\Http\Controllers\Ops;

use App\Http\Controllers\Controller;
use App\Models\ResourceDownload;
use App\Models\ResourceLead;
use App\Support\Audit\Audit;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ResourceLeadController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', ResourceLead::class);
        $q = $request->string('q')->trim()->toString();
        $needle = '%'.mb_strtolower($q).'%';

        $leads = ResourceLead::query()
            ->when($q !== '', fn (Builder $query) => $query->where(fn (Builder $query) => $query
                ->whereRaw('lower(name) like ?', [$needle])
                ->orWhere('email', 'like', $needle)
                ->orWhere('phone', 'like', $needle)))
            ->with(['downloads' => fn ($query) => $query->latest('created_at')->with('resource:id,title')])
            ->latest('updated_at')
            ->paginate(50)
            ->withQueryString();

        return Inertia::render('ops/leads', [
            'q' => $q,
            'leads' => $leads->getCollection()->map(fn (ResourceLead $lead): array => [
                'id' => $lead->id,
                'name' => $lead->name,
                'email' => $lead->email,
                'phone' => $lead->phone,
                'downloads' => $lead->downloads->map(fn (ResourceDownload $download): array => [
                    'title' => $download->resource?->title,
                    'at' => $download->created_at->toISOString(),
                ])->values()->all(),
                'first_seen' => $lead->created_at->toISOString(),
            ])->values()->all(),
            'pagination' => [
                'total' => $leads->total(),
                'previous' => $leads->previousPageUrl(),
                'next' => $leads->nextPageUrl(),
            ],
        ]);
    }

    /** One row per download, oldest first, for spreadsheets and CRMs. */
    public function export(Audit $audit): StreamedResponse
    {
        Gate::authorize('viewAny', ResourceLead::class);
        $audit->record('resource_leads.exported');

        return response()->streamDownload(function (): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }

            fputcsv($out, ['name', 'email', 'phone', 'resource', 'downloaded_at'], escape: '');
            ResourceDownload::query()
                ->with(['lead', 'resource:id,title'])
                ->orderBy('created_at')
                ->orderBy('id')
                ->chunk(500, function ($downloads) use ($out): void {
                    foreach ($downloads as $download) {
                        fputcsv($out, array_map(self::cell(...), [
                            $download->lead?->name,
                            $download->lead?->email,
                            $download->lead?->phone,
                            $download->resource?->title,
                            $download->created_at->toIso8601String(),
                        ]), escape: '');
                    }
                });
            fclose($out);
        }, 'sahkarai-resource-leads-'.now()->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Visitor-typed text must never run as a spreadsheet formula. */
    private static function cell(?string $value): string
    {
        $value ??= '';

        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }
}
