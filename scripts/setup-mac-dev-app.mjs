#!/usr/bin/env node
/**
 * On macOS dev (`electron-vite dev`), macOS Dock & Menu Bar read the app title
 * from the `.app` bundle directory name and `Contents/Info.plist` (`CFBundleName` /
 * `CFBundleDisplayName`), ignoring `app.setName()` for the Dock hover tooltip.
 *
 * This idempotent helper rebrands the local `node_modules/electron/dist` bundle
 * to `InstantDrama Magician.app` (keeping a symlink at `Electron.app` for
 * compatibility) and updates `node_modules/electron/path.txt` + `Info.plist`.
 * No-op on Linux / Windows.
 */
import {
  existsSync,
  lstatSync,
  renameSync,
  symlinkSync,
  utimesSync,
  writeFileSync
} from 'fs'
import { execFileSync } from 'child_process'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const PRODUCT_NAME = 'InstantDrama Magician'

function run() {
  if (process.platform !== 'darwin') return

  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const electronPkgDir = join(root, 'node_modules', 'electron')
  const distDir = join(electronPkgDir, 'dist')
  if (!existsSync(distDir)) return

  const origApp = join(distDir, 'Electron.app')
  const brandedApp = join(distDir, `${PRODUCT_NAME}.app`)

  if (existsSync(origApp) && !lstatSync(origApp).isSymbolicLink()) {
    if (!existsSync(brandedApp)) {
      renameSync(origApp, brandedApp)
      symlinkSync(`${PRODUCT_NAME}.app`, origApp)
    }
  }

  const targetApp = existsSync(brandedApp) ? brandedApp : origApp
  const plistPath = join(targetApp, 'Contents', 'Info.plist')
  if (!existsSync(plistPath)) return

  for (const key of ['CFBundleName', 'CFBundleDisplayName']) {
    try {
      execFileSync(
        '/usr/libexec/PlistBuddy',
        ['-c', `Set :${key} "${PRODUCT_NAME}"`, plistPath],
        { stdio: 'ignore' }
      )
    } catch {
      try {
        execFileSync(
          '/usr/libexec/PlistBuddy',
          ['-c', `Add :${key} string "${PRODUCT_NAME}"`, plistPath],
          { stdio: 'ignore' }
        )
      } catch {
        /* non-fatal */
      }
    }
  }

  if (existsSync(brandedApp)) {
    writeFileSync(
      join(electronPkgDir, 'path.txt'),
      `${PRODUCT_NAME}.app/Contents/MacOS/Electron`,
      'utf8'
    )
  }

  try {
    const now = new Date()
    utimesSync(targetApp, now, now)
    execFileSync(
      '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister',
      ['-f', targetApp],
      { stdio: 'ignore' }
    )
  } catch {
    /* non-fatal */
  }
}

run()
