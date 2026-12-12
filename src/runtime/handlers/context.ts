/**
 * Shared mutable context for all IPC/CLI/web channel handlers.
 */
import { GrokCliClient } from '../../infrastructure/ai/GrokCliClient'
import {
  ActionService,
  ComicService,
  KeyArtService,
  CharacterService,
  CostumeService,
  GenerationService,
  PropService,
  SceneService,
  StoryService,
  ChapterService,
  TimelinePersistenceService
} from '../../application/services'
import type { AppSettings } from '../../types/settings'
import type { RuntimeHandler } from '../createRuntime'
import type { HandlerHost } from '../HandlerHost'
import type { ActivityLog } from '../../infrastructure/activity/ActivityLog'
import type { SettingsStore } from '../../infrastructure/settings/SettingsStore'
import { isEphemeralGatewayKey } from '../../domain/settingsSecrets'
import { getGrokGatewayService } from '../../infrastructure/gateway/GrokGatewayService'

function settingsForAiClient(s: AppSettings): AppSettings {
  const usesGateway =
    s.llmProvider === 'grok-gateway' ||
    s.imageProvider === 'grok-gateway' ||
    s.videoProvider === 'grok-gateway'
  if (!usesGateway) return s
  try {
    const live = getGrokGatewayService().getLocalApiKey?.()
    if (!live) return s
    return {
      ...s,
      apiKey:
        s.llmProvider === 'grok-gateway' || isEphemeralGatewayKey(s.apiKey)
          ? live
          : s.apiKey,
      imageApiKey:
        s.imageProvider === 'grok-gateway' ? live : s.imageApiKey,
      videoApiKey:
        s.videoProvider === 'grok-gateway' ? live : s.videoApiKey
    }
  } catch {
    return s
  }
}

export type HandlerContext = {
  reg: (channel: string, fn: RuntimeHandler) => void
  host: HandlerHost
  settingsStore: SettingsStore
  activity: ActivityLog
  /** Live settings (updated via rebindAi) */
  get settings(): AppSettings
  /** Live AI client (updated via rebindAi) */
  get aiClient(): GrokCliClient
  rebindAi: (next: AppSettings) => void
  mediaRoot: () => string
  userDataPath: () => string
  stories: () => StoryService
  characters: () => CharacterService
  scenes: () => SceneService
  props: () => PropService
  actions: () => ActionService
  comics: () => ComicService
  keyArt: () => KeyArtService
  costumes: () => CostumeService
  timeline: () => TimelinePersistenceService
  chapters: () => ChapterService
  generation: () => GenerationService
}

export function createHandlerContext(
  reg: (channel: string, fn: RuntimeHandler) => void,
  host: HandlerHost
): HandlerContext {
  const settingsStore = host.settingsStore
  let settings = settingsStore.load()
  let aiClient = new GrokCliClient(settingsForAiClient(settings))
  const mediaRoot = (): string => host.mediaRoot
  const activity = host.activity

  const stories = (): StoryService => new StoryService(host.getPrisma())
  const characters = (): CharacterService =>
    new CharacterService(host.getPrisma())
  const scenes = (): SceneService => new SceneService(host.getPrisma())
  const props = (): PropService => new PropService(host.getPrisma())
  const actions = (): ActionService => new ActionService(host.getPrisma())
  const comics = (): ComicService => new ComicService(host.getPrisma())
  const keyArt = (): KeyArtService => new KeyArtService(host.getPrisma())
  const costumes = (): CostumeService => new CostumeService(host.getPrisma())
  const timeline = (): TimelinePersistenceService =>
    new TimelinePersistenceService(host.getPrisma())
  const chapters = (): ChapterService => new ChapterService(host.getPrisma())

  let generationService: GenerationService | null = null
  const generation = (): GenerationService => {
    if (!generationService) {
      generationService = new GenerationService(host.getPrisma(), aiClient, {
        mediaRoot: mediaRoot(),
        settings
      })
    }
    return generationService
  }

  const rebindAi = (next: AppSettings): void => {
    settings = next
    aiClient = new GrokCliClient(settingsForAiClient(settings))
    generation().rebindAi(aiClient, settings)
  }

  const userDataPath = (): string => host.userData

  return {
    reg,
    host,
    settingsStore,
    activity,
    get settings() {
      return settings
    },
    get aiClient() {
      return aiClient
    },
    rebindAi,
    mediaRoot,
    userDataPath,
    stories,
    characters,
    scenes,
    props,
    actions,
    comics,
    keyArt,
    costumes,
    timeline,
    chapters,
    generation
  }
}
