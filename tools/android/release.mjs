// Builds the signed bundle that is uploaded to Google Play: npm run android:release
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const android = path.join(root, 'android');
const windows = process.platform === 'win32';

if (!existsSync(path.join(android, 'keystore.properties'))) {
  console.error('No android/keystore.properties, so the bundle could not be signed.\nCopy android/keystore.properties.example to android/keystore.properties and fill it in (docs/PLAY_STORE.md, step 2).');
  process.exit(1);
}

function run(command, cwd) {
  console.log(`\n> ${command}`);
  const { status } = spawnSync(command, { cwd, stdio: 'inherit', shell: true });
  if (status !== 0) process.exit(status ?? 1);
}

run('npm run android:sync', root);
run(`${windows ? 'gradlew.bat' : './gradlew'} bundleRelease`, android);

const bundle = path.join(android, 'app/build/outputs/bundle/release/app-release.aab');
const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
console.log(`\nMahery ${version} is ready to upload: ${bundle} (${Math.round(statSync(bundle).size / 1e6)} MB)`);
