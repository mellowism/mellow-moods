import { readFileSync, writeFileSync } from 'node:fs';

const REPO = 'https://github.com/mellowism/mellow-moods';
const ZIP_NAME = 'mellow-moods.zip';

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'));
const manifest = JSON.parse(readFileSync('./module.json', 'utf8'));

manifest.version = pkg.version;
manifest.esmodules = [`dist/moods-v${pkg.version}.js`];
// Foundry reads the newest manifest from the latest release, and installs the zip of this exact version.
manifest.manifest = `${REPO}/releases/latest/download/module.json`;
manifest.download = `${REPO}/releases/download/v${pkg.version}/${ZIP_NAME}`;

writeFileSync('./module.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(`✓ module.json synced — version=${pkg.version}, esmodules=${manifest.esmodules[0]}, download=${manifest.download}`);
