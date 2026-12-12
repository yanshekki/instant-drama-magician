import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import {
  chmodPrivateFile,
  SETTINGS_FILE_MODE,
  stripEphemeralGatewayKeys
} from '../../domain/settingsSecrets'
import { dirname, join } from 'path'
import { migrateGatewayDefaults } from '../../domain/gatewayDefaults'
import { coerceLlmProviderPreset } from '../../domain/openaiCompatible'
import {
  DEFAULT_SETTINGS,
  mergeSettings,
  type AppSettings
} from '../../types/settings'

export class SettingsStore {
  private cache: AppSettings | null = null
  /** True if last load migrated legacy :39281 defaults */
  lastLoadMigrated = false

  constructor(private readonly filePath: string) {}

  get path(): string {
    return this.filePath
  }

  load(): AppSettings {
    if (this.cache) return this.cache
    try {
      if (existsSync(this.filePath)) {
        const raw = JSON.parse(readFileSync(this.filePath, 'utf-8')) as Partial<AppSettings>
        let merged = mergeSettings(raw)
        const { settings, migrated } = migrateGatewayDefaults(merged)
        merged = {
          ...settings,
          // Align preset tag with base URL when missing / stale
          llmProvider: coerceLlmProviderPreset(
            settings.llmProvider,
            settings.baseUrl
          )
        }
        // If URL looks like grok gateway but preset wrong after migrate
        if (migrated) {
          merged.llmProvider = 'grok-gateway'
        }
        // Refresh legacy default model name
        if (
          merged.llmProvider === 'grok-gateway' &&
          (merged.model === 'grok-cli' || !merged.model?.trim())
        ) {
          merged.model = 'grok-4.5'
        }
        this.lastLoadMigrated = migrated
        const stripped = stripEphemeralGatewayKeys(merged)
        const strippedSecrets =
          stripped.apiKey !== merged.apiKey ||
          stripped.imageApiKey !== merged.imageApiKey ||
          stripped.videoApiKey !== merged.videoApiKey
        if (strippedSecrets) {
          merged = stripped
        }
        this.cache = merged
        // Persist when new default fields were backfilled (e.g. webServerPort 8787)
        const shouldPersist =
          migrated ||
          strippedSecrets ||
          raw.llmProvider === undefined ||
          raw.model === 'grok-cli' ||
          !raw.model ||
          raw.webServerPort === undefined ||
          raw.webServerHost === undefined ||
          raw.webServerEnabled === undefined ||
          raw.webServerAuthToken === undefined
        if (shouldPersist) {
          mkdirSync(dirname(this.filePath), { recursive: true })
          writeFileSync(this.filePath, JSON.stringify(merged, null, 2), {
            encoding: 'utf-8',
            mode: SETTINGS_FILE_MODE
          })
          chmodPrivateFile(this.filePath)
        } else {
          chmodPrivateFile(this.filePath)
        }
        return this.cache
      }
    } catch {
      // corrupt file → defaults
    }
    this.lastLoadMigrated = false
    this.cache = { ...DEFAULT_SETTINGS }
    return this.cache
  }

  save(partial: Partial<AppSettings>): AppSettings {
    const next = stripEphemeralGatewayKeys(
      mergeSettings({ ...this.load(), ...partial })
    )
    mkdirSync(dirname(this.filePath), { recursive: true })
    writeFileSync(this.filePath, JSON.stringify(next, null, 2), {
      encoding: 'utf-8',
      mode: SETTINGS_FILE_MODE
    })
    chmodPrivateFile(this.filePath)
    this.cache = next
    return next
  }

  static defaultPath(userDataDir: string): string {
    return join(userDataDir, 'settings.json')
  }
}
