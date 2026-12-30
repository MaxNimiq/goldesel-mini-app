import nimiq from '@nimiq/core/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Zwei Varianten:
// - Standard: die Mini App für Nimiq Pay. Sie lädt @nimiq/core (WebAssembly) nach, um den Stake zu lesen.
// - Modus "prototyp": eine einzelne HTML-Datei nur mit Beispieldaten, zum Herumzeigen.
// host: true macht die App im WLAN erreichbar, damit Nimiq Pay sie auf dem Handy laden kann.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'prototyp' ? [vue(), viteSingleFile()] : [vue(), nimiq()],
  // Relative Pfade, damit der Build auch in einem Unterordner läuft (z. B. GitHub Pages).
  base: './',
  define: { __LIVE__: mode !== 'prototyp' },
  server: { host: true, port: 5173 },
}))
