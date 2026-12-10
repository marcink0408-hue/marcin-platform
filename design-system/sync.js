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
  { name: 'market-status', dirs: ['vendor/design-system/css', 'frontend-react/vendor/design-system/css'] },
  { name: 'notatnik-mamy', dirs: ['vendor/design-system/css'] },
  { name: 'MONOPOLY-GO---KARTY', dirs: ['vendor/design-system/css'] },
  { name: 'KALKULATOR-EMERYTALNY', dirs: ['vendor/design-system/css'] },
];

const CSS_FILES = [
  'variables.css',
  'components.css',
  'layout.css',
  'ring3d.css',
];

// Pliki, które skrypt może zapisać w katalogu docelowym aplikacji.
// Skrypt NIGDY nie usuwa ani nie modyfikuje żadnych innych plików aplikacji.
const MANAGED_FILES = [...CSS_FILES, 'VERSION'];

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

function syncToDir(vendorDir, version) {
  fs.mkdirSync(vendorDir, { recursive: true });

  let copied = 0;
  for (const file of CSS_FILES) {
    const src = path.join(DESIGN_SYSTEM_DIR, file);
    const dest = path.join(vendorDir, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      copied++;
    } else {
      console.log(`    ⚠ Brak pliku źródłowego: ${file}`);
    }
  }

  // Zapisz informację o wersji używanego design systemu (nigdy nie nadpisuje cudzych plików poza tym zestawem).
  const versionFile = path.join(vendorDir, 'VERSION');
  fs.writeFileSync(versionFile, version);

  return copied;
}

function syncToApp(app, version) {
  const appDir = path.join(APPS_DIR, app.name);
  if (!fs.existsSync(appDir)) {
    console.log(`  ⏭ Pominięto ${app.name} – katalog nie istnieje`);
    return false;
  }

  let total = 0;
  let dirsOk = 0;
  for (const relDir of app.dirs) {
    const vendorDir = path.join(appDir, relDir);
    const copied = syncToDir(vendorDir, version);
    total += copied;
    dirsOk++;
    console.log(`    ✓ ${relDir}: zsynchronizowano ${copied}/${CSS_FILES.length} plików CSS + VERSION (v${version})`);
  }

  console.log(`  ✓ ${app.name}: ${dirsOk}/${app.dirs.length} katalogi vendor zaktualizowane (${total} plików CSS)`);
  return true;
}

function main() {
  const version = readVersion();
  const targetApp = process.argv[2];

  console.log(`\n🎨 MARCIN PLATFORM Design System Sync (v${version})\n`);
  console.log(`Pliki zarządzane przez skrypt: ${MANAGED_FILES.join(', ')}`);
  console.log(`Skrypt nie usuwa ani nie modyfikuje innych plików aplikacji.\n`);

  if (targetApp) {
    const app = KNOWN_APPS.find(a => a.name === targetApp);
    if (!app) {
      console.log(`  ⚠ Nieznana aplikacja: ${targetApp}. Dostępne: ${KNOWN_APPS.map(a => a.name).join(', ')}`);
    } else {
      syncToApp(app, version);
    }
  } else {
    let ok = 0;
    for (const app of KNOWN_APPS) {
      if (syncToApp(app, version)) ok++;
    }
    console.log(`\nSynchronizacja zakończona: ${ok}/${KNOWN_APPS.length} aplikacji zaktualizowanych.\n`);
  }
}

main();
