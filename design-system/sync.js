#!/usr/bin/env node
/**
 * MARCIN PLATFORM – Synchronizacja Design Systemu
 *
 * Kopiuje pliki CSS z centralnego źródła (marcin-platform/design-system/css/)
 * do katalogów vendor/design-system/css/ w każdej aplikacji.
 *
 * Uruchomienie: node sync.js [ścieżka-do-aplikacji]
 * Bez argumentu: synchronizuje wszystkie znane aplikacje.
 *
 * Ten skrypt nie modyfikuje kodu aplikacji – tylko aktualizuje pliki CSS.
 * Każda aplikacja pozostaje niezależnym repozytorium Git.
 */

const fs = require('fs');
const path = require('path');

const DESIGN_SYSTEM_DIR = path.resolve(__dirname, 'css');
const APPS_DIR = path.resolve(__dirname, '..', '..', 'marcin-apps');

const KNOWN_APPS = [
  'market-status',
  'notatnik-mamy',
  'MONOPOLY-GO---KARTY',
  'KALKULATOR-EMERYTALNY',
];

const CSS_FILES = [
  'variables.css',
  'components.css',
  'layout.css',
  'ring3d.css',
];

function readVersion() {
  const versionFile = path.resolve(__dirname, 'VERSION');
  if (fs.existsSync(versionFile)) {
    return fs.readFileSync(versionFile, 'utf8').trim();
  }
  const pkgFile = path.resolve(__dirname, 'package.json');
  if (fs.existsSync(pkgFile)) {
    const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
    return pkg.version;
  }
  return 'unknown';
}

function syncToApp(appName, version) {
  const appDir = path.join(APPS_DIR, appName);
  const vendorDir = path.join(appDir, 'vendor', 'design-system', 'css');

  if (!fs.existsSync(appDir)) {
    console.log(`  ⏭ Pominięto ${appName} – katalog nie istnieje`);
    return false;
  }

  fs.mkdirSync(vendorDir, { recursive: true });

  let copied = 0;
  for (const file of CSS_FILES) {
    const src = path.join(DESIGN_SYSTEM_DIR, file);
    const dest = path.join(vendorDir, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      copied++;
    } else {
      console.log(`  ⚠ Brak pliku źródłowego: ${file}`);
    }
  }

  // Zapisz informację o wersji używanego design systemu
  const versionFile = path.join(vendorDir, 'VERSION');
  fs.writeFileSync(versionFile, version);

  console.log(`  ✓ ${appName}: zsynchronizowano ${copied}/${CSS_FILES.length} plików (v${version})`);
  return true;
}

function main() {
  const version = readVersion();
  const targetApp = process.argv[2];

  console.log(`\n🎨 MARCIN PLATFORM Design System Sync (v${version})\n`);

  if (targetApp) {
    syncToApp(targetApp, version);
  } else {
    let ok = 0;
    for (const app of KNOWN_APPS) {
      if (syncToApp(app, version)) ok++;
    }
    console.log(`\nSynchronizacja zakończona: ${ok}/${KNOWN_APPS} aplikacji zaktualizowanych.\n`);
  }
}

main();
