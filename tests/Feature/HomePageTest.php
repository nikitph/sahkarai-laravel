<?php

namespace Tests\Feature;

use App\Enums\Applicability;
use App\Enums\DocumentType;
use App\Enums\RegulatorySource;
use App\Models\RegulatoryDocument;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class HomePageTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_see_the_homepage_with_news_channels_in_order(): void
    {
        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('welcome')
                ->has('news', 5)
                ->where('news.0.key', 'gst')
                ->where('news.1.key', 'income_tax')
                ->where('news.2.key', 'rbi')
                ->where('news.3.key', 'nabard')
                ->where('news.4.key', 'state_rcs')
                ->where('news.4.tracked', false)
                ->has('news.4.items', 0));
    }

    public function test_news_lists_published_public_platform_documents_newest_first(): void
    {
        $this->document(RegulatorySource::Rbi, 'Older RBI circular', '2026-11-01');
        $this->document(RegulatorySource::Rbi, 'Newer RBI circular', '2026-11-20');
        $this->document(RegulatorySource::Cbic, 'CBIC GST circular', '2026-11-10');

        $this->get(route('home'))
            ->assertInertia(fn (Assert $page) => $page
                ->has('news.0.items', 1)
                ->where('news.0.items.0.title', 'CBIC GST circular')
                ->has('news.2.items', 2)
                ->where('news.2.items.0.title', 'Newer RBI circular')
                ->where('news.2.items.0.published_at', '2026-11-20')
                ->where('news.2.items.1.title', 'Older RBI circular'));
    }

    public function test_news_never_exposes_private_unpublished_or_uploaded_documents(): void
    {
        $uploader = User::factory()->create();

        $this->document(RegulatorySource::Rbi, 'Hidden from the public', '2026-11-20', public: false);
        $this->document(RegulatorySource::Rbi, 'Interpretation not published', '2026-11-20', published: false);
        $this->document(RegulatorySource::Rbi, 'Someone else\'s upload', '2026-11-20', uploader: $uploader);

        $this->get(route('home'))
            ->assertInertia(fn (Assert $page) => $page->has('news.2.items', 0));
    }

    public function test_news_drops_source_links_that_are_not_http(): void
    {
        $this->document(RegulatorySource::Gst, 'Unsafe link', '2026-11-20', sourceUrl: 'javascript:alert(1)');
        $this->document(RegulatorySource::IncomeTax, 'Safe link', '2026-11-20', sourceUrl: 'https://incometaxindia.gov.in/circular.pdf');

        $this->get(route('home'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('news.0.items.0.source_url', null)
                ->where('news.1.items.0.source_url', 'https://incometaxindia.gov.in/circular.pdf'));
    }

    private function document(
        RegulatorySource $source,
        string $title,
        string $publishedAt,
        bool $public = true,
        bool $published = true,
        ?User $uploader = null,
        ?string $sourceUrl = null,
    ): RegulatoryDocument {
        $document = RegulatoryDocument::create([
            'source' => $source,
            'source_document_id' => uniqid($source->value.'-', true),
            'title' => $title,
            'document_type' => DocumentType::Circular,
            'applicability' => Applicability::Generic,
            'published_at' => $publishedAt,
            'source_url' => $sourceUrl,
            'is_public' => $public,
            'uploaded_by_user_id' => $uploader?->getKey(),
        ]);
        $version = $document->versions()->create([
            'version' => 1,
            'status' => $published ? 'published' : 'acquired',
            'extraction_status' => 'ok',
            'interpretation_status' => $published ? 'published' : 'pending',
            'original_path' => "originals/{$source->value}/test.pdf",
            'original_filename' => 'test.pdf',
            'mime_type' => 'application/pdf',
            'sha256' => str_repeat('a', 64),
            'extracted_text' => 'Extracted source text.',
            'acquired_at' => now(),
        ]);

        if ($published) {
            $version->interpretation()->create([
                'status' => 'published',
                'locale_payloads' => ['en' => ['summary' => 'Summary.']],
                'published_at' => now(),
            ]);
        }

        return $document;
    }
}
