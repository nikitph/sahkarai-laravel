<?php

namespace App\Services\Archive;

use App\Enums\RegulatorySource;
use App\Models\RegulatoryDocument;

/**
 * The homepage news strip: the latest platform publications per regulator,
 * readable by guests. Only public, platform-ingested documents with a
 * published interpretation qualify — the same rule the archive applies to
 * platform documents — and private uploads never appear.
 */
class PublicNewsFeed
{
    /**
     * Homepage channels, in display order. A channel with no sources is one
     * the archive does not ingest yet; it is listed so the page can say so.
     *
     * @var array<string, array{label: string, sources: array<int, RegulatorySource>}>
     */
    private const CHANNELS = [
        'gst' => ['label' => 'GST', 'sources' => [RegulatorySource::Gst, RegulatorySource::Cbic]],
        'income_tax' => ['label' => 'Income Tax', 'sources' => [RegulatorySource::IncomeTax]],
        'rbi' => ['label' => 'RBI', 'sources' => [RegulatorySource::Rbi]],
        'nabard' => ['label' => 'NABARD', 'sources' => [RegulatorySource::Nabard]],
        'state_rcs' => ['label' => 'State RCS', 'sources' => []],
    ];

    /**
     * @return array<int, array{key: string, label: string, tracked: bool, items: array<int, array{id: int, title: string, reference_number: string|null, published_at: string|null, source_url: string|null}>}>
     */
    public function channels(int $perChannel = 5): array
    {
        return collect(self::CHANNELS)
            ->map(fn (array $channel, string $key): array => [
                'key' => $key,
                'label' => $channel['label'],
                'tracked' => $channel['sources'] !== [],
                'items' => $channel['sources'] === [] ? [] : $this->latest($channel['sources'], $perChannel),
            ])
            ->values()
            ->all();
    }

    /**
     * @param  array<int, RegulatorySource>  $sources
     * @return array<int, array{id: int, title: string, reference_number: string|null, published_at: string|null, source_url: string|null}>
     */
    private function latest(array $sources, int $limit): array
    {
        return RegulatoryDocument::query()
            ->whereIn('source', $sources)
            ->whereNull('uploaded_by_user_id')
            ->where('is_public', true)
            ->whereHas('publishedVersions')
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get(['id', 'title', 'reference_number', 'published_at', 'source_url'])
            ->map(fn (RegulatoryDocument $document): array => [
                'id' => $document->id,
                'title' => $document->title,
                'reference_number' => $document->reference_number,
                'published_at' => $document->published_at?->toDateString(),
                'source_url' => $this->safeUrl($document->source_url),
            ])
            ->all();
    }

    private function safeUrl(?string $url): ?string
    {
        if ($url === null) {
            return null;
        }

        $scheme = strtolower((string) parse_url($url, PHP_URL_SCHEME));

        return in_array($scheme, ['http', 'https'], true) ? $url : null;
    }
}
