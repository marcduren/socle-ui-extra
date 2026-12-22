import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

/** Racine de la bibliothèque (dossier parent). */
const extra = fileURLToPath(new URL('..', import.meta.url))

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    // `import … from 'socle-ui-extra'` pointe sur les sources du dossier parent, comme un paquet installé.
    alias: { 'socle-ui-extra': extra },
    // Les composants sont hors de demo/ : sans dedupe, `import 'vue'` y chercherait
    // un autre node_modules, et deux copies de Vue cohabiteraient. Idem pour socle-ui,
    // importé par SocleTimeInput.
    dedupe: ['vue', 'socle-ui'],
  },
  server: {
    // Autorise le serveur de dev à lire les fichiers du dossier parent.
    fs: { allow: [extra] },
  },
})
