import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
            fonts: [
                bunny('Instrument Sans', {
                    weights: [400, 500, 600],
                }),
                // The public homepage's faces. Geist carries text and
                // headlines; Geist Mono the small labels; Instrument Serif
                // italic the odd accent word. Only Geist is preloaded.
                bunny('Geist', {
                    weights: [400, 500, 600],
                    preload: [{ weight: 500, style: 'normal' }],
                }),
                bunny('Geist Mono', {
                    weights: [400, 500],
                    preload: false,
                }),
                bunny('Instrument Serif', {
                    weights: [400],
                    styles: ['italic'],
                    preload: false,
                }),
            ],
        }),
        inertia(),
        react({
            babel: {
                plugins: ['babel-plugin-react-compiler'],
            },
        }),
        tailwindcss(),
        wayfinder({
            formVariants: true,
        }),
    ],
});
