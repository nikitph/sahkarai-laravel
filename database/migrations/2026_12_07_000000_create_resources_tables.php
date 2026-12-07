<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Platform-owned downloadable PDFs. Not tenant data: every visitor sees
        // the same published set, and only SaaS admins manage it.
        Schema::create('resource_files', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('file_path');
            $table->string('original_filename');
            $table->unsignedBigInteger('size_bytes');
            $table->string('cover_path')->nullable();
            $table->timestamp('published_at')->nullable()->index();
            $table->foreignId('uploaded_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // One row per person, keyed by email; name and phone keep the latest
        // values they entered.
        Schema::create('resource_leads', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('phone', 20);
            $table->timestamps();
        });

        Schema::create('resource_downloads', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('resource_file_id')->constrained()->cascadeOnDelete();
            $table->foreignId('resource_lead_id')->constrained()->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['resource_file_id', 'created_at']);
            $table->index(['resource_lead_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('resource_downloads');
        Schema::dropIfExists('resource_leads');
        Schema::dropIfExists('resource_files');
    }
};
