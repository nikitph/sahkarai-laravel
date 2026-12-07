<?php

namespace Database\Factories;

use App\Models\ResourceFile;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<ResourceFile> */
class ResourceFileFactory extends Factory
{
    public function definition(): array
    {
        $title = fake()->sentence(4);

        return [
            'slug' => Str::slug($title).'-'.Str::lower(Str::random(5)),
            'title' => $title,
            'description' => fake()->sentence(12),
            'file_path' => 'resources/'.Str::uuid().'.pdf',
            'original_filename' => 'guide.pdf',
            'size_bytes' => 1024,
            'published_at' => now()->subMinute(),
        ];
    }

    public function draft(): static
    {
        return $this->state(fn () => ['published_at' => null]);
    }
}
