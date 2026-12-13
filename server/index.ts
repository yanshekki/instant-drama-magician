/**
 * CLI entry for self-hosted web server.
 *
 *   IDM_DATA_DIR=/path IDM_AUTH_TOKEN=secret IDM_PORT=8787 npx tsx server/index.ts
 *
 * Default data dir matches desktop/CLI OS home paths (see domain/appPaths).
 */
import { resolve } from 'path'
import { EmbeddedWebServer } from '../src/infrastructure/webserver/EmbeddedWebServer'
import {
  normalizePrismaSqliteUrl,
  resolveAppPaths
} from '../src/domain/appPaths'
import { migrateAppDataIfNeeded } from '../src/application/services/AppDataMigrationService'
import { resolveServerAppVersion } from '../src/domain/serverAppVersion'
import { SettingsStore } from '../src/infrastructure/settings/SettingsStore'
import { resolveOrMintWebAuthToken } from '../src/domain/webServerToken'
import { isAuthDisabledFromEnv } from '../src/domain/webAuth'

const PORT = Number(process.env.IDM_PORT || 8787)
const HOST = process.env.IDM_HOST || '127.0.0.1'
const appPaths = resolveAppPaths({
  envDataDir: process.env.IDM_DATA_DIR,
  profile: process.env.IDM_PROFILE || 'default',
  isDevRuntime: false
})
const DATA_DIR = appPaths.dataRoot
const AUTH_TOKEN = (process.env.IDM_AUTH_TOKEN || '').trim()
const AUTH_DISABLED = isAuthDisabledFromEnv()
const STATIC_DIR = resolve(
  process.env.IDM_STATIC_DIR || resolve(process.cwd(), 'out', 'renderer')
)

function log(...args: unknown[]): void {
  // eslint-disable-next-line no-console
  console.log('[idm-server]', ...args)
}

async function main(): Promise<void> {
  try {
    const mig = migrateAppDataIfNeeded({
      paths: appPaths,
      cwd: process.cwd()
    })
    if (mig.actions.length) log('migration', mig.actions.join('; '))
  } catch {
    /* non-fatal */
  }

  process.env.DATABASE_URL = normalizePrismaSqliteUrl(
    process.env.DATABASE_URL?.trim() || appPaths.databaseUrl
  )

  if (AUTH_DISABLED) {
    log('WARNING: IDM_AUTH_DISABLED is on — local tests only, never on a shared host')
  }

  const settingsStore = new SettingsStore(SettingsStore.defaultPath(DATA_DIR))
  const stored = settingsStore.load()
  const minted = resolveOrMintWebAuthToken({
    envToken: AUTH_TOKEN,
    storedToken: stored.webServerAuthToken || '',
    authDisabled: AUTH_DISABLED,
    save: (token) => {
      settingsStore.save({ webServerAuthToken: token })
    }
  })
  if (minted.minted) {
    log(`generated auth token (saved to settings.json)`)
    log(`IDM_AUTH_TOKEN=${minted.token}`)
  }

  const server = new EmbeddedWebServer()
  const status = await server.start({
    dataDir: DATA_DIR,
    port: PORT,
    host: HOST,
    authToken: minted.token,
    authDisabled: AUTH_DISABLED,
    staticDir: STATIC_DIR,
    appVersion: resolveServerAppVersion({
      requireFrom: typeof __filename !== 'undefined' ? __filename : undefined
    }),
    // Web server is a published runtime (not Electron dev). UI uses channel=web
    // for updates; isPackaged only affects desktop electron-updater paths.
    isPackaged: true
  })

  log(`dataDir=${DATA_DIR}`)
  log(`database=${appPaths.databasePath}`)
  log(`staticDir=${STATIC_DIR} (ready=${status.staticReady})`)
  log(
    `auth=${status.authDisabled ? 'DISABLED' : 'token required'}`
  )
  log(`channels=${status.channels}`)
  log(`listening ${status.url}`)

  const shutdown = (): void => {
    log('shutting down…')
    void server.stop().then(() => process.exit(0))
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
