import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    // iPhone 主畫面圖示用不透明底色
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#0f766e' } },
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: '#0f766e' } },
    transparent: { ...minimal2023Preset.transparent, padding: 0 },
  },
  images: ['public/icons/icon.svg'],
});
