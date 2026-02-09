const esbuild = require('esbuild');

esbuild.build({
  entryPoints: ['dist/index.js'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  outfile: 'dist/bundle.js',
  external: ['axios', 'zod', 'dotenv'],
  sourcemap: true,
  minify: false,
}).catch(() => process.exit(1));
