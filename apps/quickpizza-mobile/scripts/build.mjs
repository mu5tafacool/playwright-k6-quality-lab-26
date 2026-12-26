/**
 * Builds the app as a release build with its JavaScript inside, so tests need no Metro server.
 *
 *   npm run build:android              -> build/QuickPizza.apk  (emulator)
 *   npm run build:ios                  -> build/QuickPizza.app  (simulator)
 *   npm run build:android -- --clean   regenerates the native project first
 *
 * android/ and ios/ are generated from app.json by `expo prebuild` and are not in git.
 */
import { spawnSync } from 'node:child_process';
import console from 'node:console';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = path.resolve(import.meta.dirname, '..');
const output = path.join(root, 'build');
const [platform, ...flags] = process.argv.slice(2);

function run(command, args, { cwd = root, env = {} } = {}) {
  console.log(`\n> ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function prebuild() {
  const clean = flags.includes('--clean') ? ['--clean'] : [];
  run('npx', ['expo', 'prebuild', '--platform', platform, '--no-install', ...clean], {
    env: { CI: '1' },
  });
}

function publish(from, name) {
  const to = path.join(output, name);
  mkdirSync(output, { recursive: true });
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true, verbatimSymlinks: true });
  console.log(`\nBuilt ${path.relative(root, to)}`);
}

/** React Native's Gradle plugin compiles with JDK 17. Homebrew's copy is used when it is there. */
function jdk17() {
  const homebrew = '/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home';
  return existsSync(homebrew) ? { JAVA_HOME: homebrew } : {};
}

const builders = {
  android() {
    prebuild();
    // Only the CPU type of the emulator on this computer; all four would take far longer.
    const abi = process.arch === 'arm64' ? 'arm64-v8a' : 'x86_64';
    run('./gradlew', ['assembleRelease', `-PreactNativeArchitectures=${abi}`], {
      cwd: path.join(root, 'android'),
      env: jdk17(),
    });
    publish(
      path.join(root, 'android/app/build/outputs/apk/release/app-release.apk'),
      'QuickPizza.apk',
    );
  },

  ios() {
    prebuild();
    const ios = path.join(root, 'ios');
    const arch = process.arch === 'arm64' ? 'arm64' : 'x86_64';
    run('pod', ['install'], { cwd: ios, env: { LANG: 'en_US.UTF-8' } });
    run(
      'xcodebuild',
      [
        ...['-workspace', 'QuickPizza.xcworkspace', '-scheme', 'QuickPizza'],
        ...['-configuration', 'Release', '-sdk', 'iphonesimulator'],
        ...['-destination', 'generic/platform=iOS Simulator', '-derivedDataPath', 'build'],
        ...['-quiet', `ARCHS=${arch}`, 'build'],
      ],
      { cwd: ios },
    );
    publish(
      path.join(ios, 'build/Build/Products/Release-iphonesimulator/QuickPizza.app'),
      'QuickPizza.app',
    );
  },
};

if (!Object.hasOwn(builders, platform ?? '')) {
  console.error('Usage: node scripts/build.mjs <android|ios> [--clean]');
  process.exit(2);
}
builders[platform]();
