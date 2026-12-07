<?php

namespace Tests\Feature;

use App\Models\ResourceDownload;
use App\Models\ResourceFile;
use App\Models\ResourceLead;
use App\Models\User;
use App\Support\Resources\LeadCookie;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ResourceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['sahkarai.storage_disk' => 'local']);
        Storage::fake('local');
    }

    public function test_guests_see_only_published_resources(): void
    {
        $published = ResourceFile::factory()->create(['title' => 'Cyber hygiene for PACS']);
        ResourceFile::factory()->draft()->create(['title' => 'Unfinished draft']);

        $this->get(route('resources.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('resources/index')
                ->has('resources', 1)
                ->where('resources.0.title', 'Cyber hygiene for PACS')
                ->where('resources.0.download_url', route('resources.download', $published))
                ->where('lead', null));
    }

    public function test_drafts_do_not_exist_for_visitors(): void
    {
        $draft = ResourceFile::factory()->draft()->create();
        $lead = ResourceLead::create(['name' => 'Asha', 'email' => 'asha@example.test', 'phone' => '9876543210']);

        $this->withCookie(LeadCookie::NAME, (string) $lead->id)
            ->get(route('resources.download', $draft))
            ->assertNotFound();
        $this->get(route('resources.cover', $draft))->assertNotFound();
    }

    public function test_download_without_details_sends_the_visitor_back_to_the_form(): void
    {
        $resource = $this->storedResource();

        $this->get(route('resources.download', $resource))
            ->assertRedirect(route('resources.index', ['download' => $resource->slug]));
        $this->assertDatabaseCount('resource_downloads', 0);
    }

    public function test_lead_capture_normalizes_details_and_remembers_the_browser(): void
    {
        $response = $this->from(route('resources.index'))->post(route('resources.leads.store'), [
            'name' => '  Asha Patil ',
            'email' => ' Asha@Example.TEST ',
            'phone' => '+91 98765-43210',
        ]);

        $response->assertRedirect(route('resources.index'))->assertSessionHasNoErrors();
        $lead = ResourceLead::sole();
        $this->assertSame('Asha Patil', $lead->name);
        $this->assertSame('asha@example.test', $lead->email);
        $this->assertSame('+919876543210', $lead->phone);
        $response->assertCookie(LeadCookie::NAME, (string) $lead->id);
    }

    public function test_lead_capture_rejects_invalid_details(): void
    {
        $this->from(route('resources.index'))->post(route('resources.leads.store'), [
            'name' => 'A',
            'email' => 'not-an-email',
            'phone' => '12345',
        ])->assertSessionHasErrors(['name', 'email', 'phone']);

        $this->assertDatabaseCount('resource_leads', 0);
    }

    public function test_a_returning_email_updates_the_existing_lead(): void
    {
        ResourceLead::create(['name' => 'Old Name', 'email' => 'asha@example.test', 'phone' => '9876543210']);

        $this->post(route('resources.leads.store'), [
            'name' => 'Asha Patil',
            'email' => 'ASHA@example.test',
            'phone' => '9123456789',
        ])->assertSessionHasNoErrors();

        $lead = ResourceLead::sole();
        $this->assertSame('Asha Patil', $lead->name);
        $this->assertSame('9123456789', $lead->phone);
    }

    public function test_a_remembered_visitor_downloads_the_pdf_and_the_download_is_logged(): void
    {
        $resource = $this->storedResource('Cyber hygiene for PACS');
        $lead = ResourceLead::create(['name' => 'Asha', 'email' => 'asha@example.test', 'phone' => '9876543210']);

        $response = $this->withCookie(LeadCookie::NAME, (string) $lead->id)
            ->get(route('resources.download', $resource));

        $response->assertOk()->assertDownload('cyber-hygiene-for-pacs.pdf');
        $this->assertDatabaseHas('resource_downloads', [
            'resource_file_id' => $resource->id,
            'resource_lead_id' => $lead->id,
        ]);

        $this->withCookie(LeadCookie::NAME, (string) $lead->id)
            ->get(route('resources.index'))
            ->assertInertia(fn (Assert $page) => $page->where('lead.name', 'Asha'));
    }

    public function test_a_forged_unencrypted_lead_cookie_is_ignored(): void
    {
        $resource = $this->storedResource();
        $lead = ResourceLead::create(['name' => 'Asha', 'email' => 'asha@example.test', 'phone' => '9876543210']);

        $this->withUnencryptedCookie(LeadCookie::NAME, (string) $lead->id)
            ->get(route('resources.download', $resource))
            ->assertRedirect();
        $this->assertDatabaseCount('resource_downloads', 0);
    }

    public function test_not_you_forgets_the_browser_but_keeps_the_lead(): void
    {
        $lead = ResourceLead::create(['name' => 'Asha', 'email' => 'asha@example.test', 'phone' => '9876543210']);

        $this->withCookie(LeadCookie::NAME, (string) $lead->id)
            ->delete(route('resources.leads.forget'))
            ->assertCookieExpired(LeadCookie::NAME);
        $this->assertModelExists($lead);
    }

    public function test_admins_upload_a_pdf_with_a_cover_and_the_upload_is_audited(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post(route('ops.resources.store'), [
            'title' => 'GST for credit societies',
            'description' => 'A primer.',
            'file' => UploadedFile::fake()->create('primer.pdf', 200, 'application/pdf'),
            'cover' => UploadedFile::fake()->image('cover.png', 800, 600),
            'publish' => true,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $resource = ResourceFile::sole();
        $this->assertSame('gst-for-credit-societies', $resource->slug);
        $this->assertTrue($resource->isPublished());
        $this->assertSame('primer.pdf', $resource->original_filename);
        Storage::disk('local')->assertExists([$resource->file_path, (string) $resource->cover_path]);
        $this->assertDatabaseHas('audit_events', [
            'actor_id' => $admin->id,
            'event' => 'resource.created',
            'subject_id' => $resource->id,
        ]);
    }

    public function test_uploads_must_be_pdfs(): void
    {
        $admin = User::factory()->admin()->create();

        // A real temporary file, so validation sniffs its bytes instead of
        // trusting the .pdf name the way fake uploads do.
        $path = tempnam(sys_get_temp_dir(), 'not-pdf');
        file_put_contents((string) $path, 'plain text pretending to be a PDF');

        $this->actingAs($admin)->post(route('ops.resources.store'), [
            'title' => 'Not a PDF',
            'file' => new UploadedFile((string) $path, 'notes.pdf', null, null, true),
        ])->assertSessionHasErrors('file');

        $this->assertDatabaseCount('resource_files', 0);
    }

    public function test_slugs_stay_unique(): void
    {
        $admin = User::factory()->admin()->create();
        ResourceFile::factory()->create(['slug' => 'annual-checklist']);

        $this->actingAs($admin)->post(route('ops.resources.store'), [
            'title' => 'Annual checklist',
            'file' => UploadedFile::fake()->create('checklist.pdf', 10, 'application/pdf'),
        ])->assertSessionHasNoErrors();

        $this->assertDatabaseHas('resource_files', ['slug' => 'annual-checklist-2', 'published_at' => null]);
    }

    public function test_admins_publish_unpublish_and_delete_resources(): void
    {
        $admin = User::factory()->admin()->create();
        $resource = $this->storedResource();

        $this->actingAs($admin)->patch(route('ops.resources.update', $resource), ['published' => false])
            ->assertSessionHasNoErrors();
        $this->assertNull($resource->refresh()->published_at);

        $this->actingAs($admin)->patch(route('ops.resources.update', $resource), ['published' => true]);
        $this->assertTrue($resource->refresh()->isPublished());

        $this->actingAs($admin)->delete(route('ops.resources.destroy', $resource))->assertRedirect();
        $this->assertModelMissing($resource);
        Storage::disk('local')->assertMissing($resource->file_path);
    }

    public function test_only_admins_manage_resources_and_see_leads(): void
    {
        $member = User::factory()->tier2()->create();
        $resource = ResourceFile::factory()->create();

        $this->actingAs($member)->get(route('ops.resources.index'))->assertForbidden();
        $this->actingAs($member)->post(route('ops.resources.store'), [
            'title' => 'Sneaky',
            'file' => UploadedFile::fake()->create('x.pdf', 10, 'application/pdf'),
        ])->assertForbidden();
        $this->actingAs($member)->patch(route('ops.resources.update', $resource), ['published' => false])->assertForbidden();
        $this->actingAs($member)->delete(route('ops.resources.destroy', $resource))->assertForbidden();
        $this->actingAs($member)->get(route('ops.leads.index'))->assertForbidden();
        $this->actingAs($member)->get(route('ops.leads.export'))->assertForbidden();
        $this->assertModelExists($resource);

        auth()->logout();
        $this->get(route('ops.leads.export'))->assertRedirect(route('login'));
    }

    public function test_admins_see_leads_with_their_downloads(): void
    {
        $admin = User::factory()->admin()->create();
        $resource = ResourceFile::factory()->create(['title' => 'GST primer']);
        $lead = ResourceLead::create(['name' => 'Asha', 'email' => 'asha@example.test', 'phone' => '9876543210']);
        ResourceDownload::create(['resource_file_id' => $resource->id, 'resource_lead_id' => $lead->id]);
        ResourceLead::create(['name' => 'Ravi', 'email' => 'ravi@example.test', 'phone' => '9000000000']);

        $this->actingAs($admin)->get(route('ops.leads.index', ['q' => 'ASHA']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('ops/leads')
                ->has('leads', 1)
                ->where('leads.0.email', 'asha@example.test')
                ->where('leads.0.downloads.0.title', 'GST primer')
                ->where('pagination.total', 1));
    }

    public function test_csv_export_lists_each_download_and_neutralises_formulas(): void
    {
        $admin = User::factory()->admin()->create();
        $resource = ResourceFile::factory()->create(['title' => 'GST primer']);
        $lead = ResourceLead::create(['name' => '=HYPERLINK("http://evil.test")', 'email' => 'asha@example.test', 'phone' => '+919876543210']);
        ResourceDownload::create(['resource_file_id' => $resource->id, 'resource_lead_id' => $lead->id]);

        $response = $this->actingAs($admin)->get(route('ops.leads.export'));

        $response->assertOk()->assertDownload();
        $csv = $response->streamedContent();
        $rows = array_map('str_getcsv', array_filter(explode("\n", trim($csv))));
        $this->assertSame(['name', 'email', 'phone', 'resource', 'downloaded_at'], $rows[0]);
        $this->assertSame('\'=HYPERLINK("http://evil.test")', $rows[1][0]);
        $this->assertSame('\'+919876543210', $rows[1][2]);
        $this->assertSame('GST primer', $rows[1][3]);
        $this->assertDatabaseHas('audit_events', ['actor_id' => $admin->id, 'event' => 'resource_leads.exported']);
    }

    private function storedResource(string $title = 'A resource'): ResourceFile
    {
        $resource = ResourceFile::factory()->create(['title' => $title]);
        Storage::disk('local')->put($resource->file_path, '%PDF-1.4 test');

        return $resource;
    }
}
