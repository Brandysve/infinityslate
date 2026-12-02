import { defineConfig } from 'vite';

export default defineConfig({
  // Chemins relatifs : le site fonctionne aussi bien à la racine d'un domaine que dans un sous-dossier
  base: './',
  server: { open: true },
  build: { outDir: 'dist', emptyOutDir: true },
});
