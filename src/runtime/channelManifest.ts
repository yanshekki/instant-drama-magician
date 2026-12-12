/**
 * Channel catalog for CLI help + agent tool schemas.
 * Names match IPC / createRuntime. Descriptions are agent-facing English.
 */
export interface ChannelSpec {
  channel: string
  description: string
  /** Rough arg hints for agents */
  argsHint?: string
  destructive?: boolean
  desktopOnly?: boolean
  /**
   * UI production path prefers mediaGen:*; these remain for CLI / tests / commit helpers.
   * Prefer mediaGen:extract → polish → generateImage (+ videoPrep:confirm for video).
   */
  deprecated?: boolean
}

/** Core channels available in headless/web runtime today */
export const CORE_CHANNELS: ChannelSpec[] = [
  { channel: 'stories:list', description: 'List all stories', argsHint: '[]' },
  { channel: 'stories:get', description: 'Get story by id', argsHint: '["storyId"]' },
  {
    channel: 'stories:create',
    description: 'Create story',
    argsHint: '[{"title":"My drama"}]'
  },
  {
    channel: 'stories:update',
    description: 'Update story fields',
    argsHint: '["id", {"title":"..."}]'
  },
  {
    channel: 'stories:delete',
    description: 'Delete story',
    argsHint: '["id"]',
    destructive: true
  },
  {
    channel: 'stories:seedDemo',
    description: 'Seed demo story',
    argsHint: '["zh-HK"|"en"]'
  },
  { channel: 'chapters:list', description: 'List story chapters', argsHint: '["storyId"]' },
  {
    channel: 'chapters:create',
    description: 'Create a story chapter',
    argsHint: '[{"storyId":"…","title":"…","body":"…"}]'
  },
  {
    channel: 'chapters:update',
    description: 'Update a story chapter',
    argsHint: '["id", {"title":"…","body":"…"}]'
  },
  {
    channel: 'chapters:delete',
    description: 'Delete a story chapter',
    argsHint: '["id"]',
    destructive: true
  },
  {
    channel: 'chapters:reorder',
    description: 'Reorder story chapters',
    argsHint: '["storyId", ["id1","id2"]]'
  },
  {
    channel: 'chapters:aiFill',
    description: 'AI generate story chapters from idea',
    argsHint: '[{storyId, idea, locale, replace}]'
  },
  {
    channel: 'chapters:aiPolish',
    description: 'AI polish one story chapter',
    argsHint: '[{storyId, chapterId, idea, locale}]'
  },
  {
    channel: 'chapters:generateCast',
    description: 'Extract/create characters scenes props actions from chapters',
    argsHint: '[{storyId, preview, drafts, locale}]'
  },
  { channel: 'characters:list', description: 'List characters', argsHint: '[{}]' },
  {
    channel: 'characters:get',
    description: 'Get character by id',
    argsHint: '["id"]'
  },
  {
    channel: 'characters:create',
    description: 'Create character',
    argsHint: '[{"name":"..."}]'
  },
  {
    channel: 'characters:update',
    description: 'Update character',
    argsHint: '["id", {...}]'
  },
  {
    channel: 'characters:delete',
    description: 'Delete character',
    argsHint: '["id"]',
    destructive: true
  },
  { channel: 'scenes:list', description: 'List scenes', argsHint: '[{}]' },
  { channel: 'scenes:create', description: 'Create scene', argsHint: '[{...}]' },
  { channel: 'scenes:update', description: 'Update scene', argsHint: '["id", {...}]' },
  {
    channel: 'scenes:delete',
    description: 'Delete scene',
    argsHint: '["id"]',
    destructive: true
  },
  { channel: 'props:list', description: 'List props', argsHint: '[{}]' },
  { channel: 'props:create', description: 'Create prop', argsHint: '[{...}]' },
  { channel: 'props:update', description: 'Update prop', argsHint: '["id", {...}]' },
  {
    channel: 'props:delete',
    description: 'Delete prop',
    argsHint: '["id"]',
    destructive: true
  },
  { channel: 'actions:list', description: 'List actions', argsHint: '[{}]' },
  { channel: 'comics:get', description: 'Get story comic book + pages', argsHint: '["storyId"]' },
  {
    channel: 'comics:update',
    description: 'Update comic book fields',
    argsHint: '["storyId", {...}]'
  },
  { channel: 'comics:addPage', description: 'Add a comic page', argsHint: '["storyId", {...}]' },
  {
    channel: 'comics:updatePage',
    description: 'Update comic page',
    argsHint: '["pageId", {...}]'
  },
  {
    channel: 'comics:deletePage',
    description: 'Delete comic page',
    argsHint: '["pageId"]',
    destructive: true
  },
  {
    channel: 'comics:autoPaginate',
    description: 'Paginate unbound timeline beats into comic pages',
    argsHint: '["storyId", "grid-2x2"]'
  },
  {
    channel: 'comics:importToTimeline',
    description: 'Copy comic page onto bound timeline continuity stills',
    argsHint: '["pageId"]'
  },
  {
    channel: 'comics:deletePageVideo',
    description: 'Delete one comic page video version',
    argsHint: '["pageId", "videoId"]',
    destructive: true
  },
  {
    channel: 'comics:setPageVideoPrimary',
    description: 'Set comic page export video version',
    argsHint: '["pageId", "videoId"]'
  },
  { channel: 'keyArt:get', description: 'Get story key-art book + shots', argsHint: '["storyId"]' },
  {
    channel: 'keyArt:update',
    description: 'Update key-art book fields',
    argsHint: '["storyId", {...}]'
  },
  { channel: 'keyArt:addShot', description: 'Add a key-art shot', argsHint: '["storyId", {...}]' },
  {
    channel: 'keyArt:updateShot',
    description: 'Update key-art shot',
    argsHint: '["shotId", {shotType?, cameraTemplateId?, brief?, ...}]'
  },
  {
    channel: 'keyArt:deleteShot',
    description: 'Delete key-art shot',
    argsHint: '["shotId"]',
    destructive: true
  },
  {
    channel: 'keyArt:deleteShotImage',
    description: 'Delete one key-art still version',
    argsHint: '["shotId", "imageId"]',
    destructive: true
  },
  {
    channel: 'keyArt:setShotImagePrimary',
    description: 'Set key-art primary still version',
    argsHint: '["shotId", "imageId"]'
  },
  {
    channel: 'keyArt:setAsStoryCover',
    description: 'Set story cover from a key-art still',
    argsHint: '["shotId"]'
  },
  { channel: 'actions:get', description: 'Get action', argsHint: '["id"]' },
  { channel: 'actions:create', description: 'Create action', argsHint: '[{...}]' },
  { channel: 'actions:update', description: 'Update action', argsHint: '["id", {...}]' },
  {
    channel: 'actions:delete',
    description: 'Delete action',
    argsHint: '["id"]',
    destructive: true
  },
  { channel: 'costumes:list', description: 'List costumes', argsHint: '[]' },
  { channel: 'costumes:create', description: 'Create costume', argsHint: '[{...}]' },
  {
    channel: 'costumes:update',
    description: 'Update costume',
    argsHint: '["id", {...}]'
  },
  {
    channel: 'costumes:delete',
    description: 'Delete costume',
    argsHint: '["id"]',
    destructive: true
  },
  {
    channel: 'timeline:list',
    description: 'List timeline entries for story',
    argsHint: '["storyId"]'
  },
  {
    channel: 'timeline:create',
    description: 'Create timeline beat',
    argsHint:
      '[{storyId, dialogue?, cameraTemplateId?, characterIds? (max 4), sceneIds? (max 2), propIds? (max 4), actionIds? (max 4), ...}]'
  },
  {
    channel: 'timeline:update',
    description: 'Update timeline entry',
    argsHint:
      '["id", {characterIds? (max 4), sceneIds? (max 2), propIds? (max 4), actionIds? (max 4), cameraTemplateId?, ...}]'
  },
  {
    channel: 'timeline:delete',
    description: 'Delete timeline entry',
    argsHint: '["id"]',
    destructive: true
  },
  {
    channel: 'timeline:reorder',
    description: 'Reorder timeline',
    argsHint: '["storyId", ["id1","id2"]]'
  },
  { channel: 'settings:get', description: 'Get app settings (secrets may be present)' },
  {
    channel: 'settings:set',
    description: 'Merge settings partial',
    argsHint: '[{"locale":"zh-HK","generateAudio":true,"grokVideoVoice":"ara"}]'
  },
  { channel: 'ai:status', description: 'AI provider status' },
  { channel: 'ai:listModels', description: 'List available models' },
  { channel: 'ai:listSdModels', description: 'List Stable Diffusion checkpoints' },
  { channel: 'ai:testChat', description: 'Smoke-test chat provider' },
  { channel: 'app:getInfo', description: 'App version and paths' },
  {
    channel: 'app:exportFullBackup',
    description: 'Export full data zip (headless: path in result)'
  },
  {
    channel: 'app:importFullBackup',
    description: 'Import full backup zip',
    argsHint: '["/path/to.zip"]',
    destructive: true,
    desktopOnly: true
  },
  {
    channel: 'project:exportBackup',
    description: 'Export single project backup'
  },
  {
    channel: 'project:importBackup',
    description: 'Import project backup',
    destructive: true
  },
  { channel: 'diagnostics:full', description: 'Full diagnostics probe' },
  { channel: 'activity:recent', description: 'Recent activity log', argsHint: '[80]' },
  { channel: 'activity:getPath', description: 'Activity log file path' },
  { channel: 'media:checkFfmpeg', description: 'Probe FFmpeg binary' },
  {
    channel: 'media:toPreviewUrl',
    description: 'Resolve media path to preview URL',
    argsHint: '["/abs/path"]'
  },
  {
    channel: 'media:saveAs',
    description: 'Copy media to destination',
    argsHint: '["src","dest"]'
  },
  { channel: 'updates:status', description: 'Update status (channel-aware)' },
  { channel: 'updates:check', description: 'Check GitHub Releases (desktop packaged)' },
  { channel: 'updates:download', description: 'Download desktop update', desktopOnly: true },
  { channel: 'updates:install', description: 'Quit and install desktop update', desktopOnly: true },
  { channel: 'updates:checkNpm', description: 'Check npm registry for CLI package' },
  {
    channel: 'updates:openReleasePage',
    description: 'Open GitHub Releases in browser',
    argsHint: '["1.2.0"?]'
  },
  {
    channel: 'shell:openPath',
    description: 'Open path (headless may no-op)',
    desktopOnly: true
  },
  {
    channel: 'shell:showItemInFolder',
    description: 'Reveal in folder (desktop)',
    desktopOnly: true
  },
  {
    channel: 'shell:openExternal',
    description: 'Open external URL (desktop)',
    desktopOnly: true
  },
  {
    channel: 'desktopNotify:show',
    description: 'Show an OS completion notification',
    argsHint: '[{title, body, silent?, tag?, unfocusedOnly?}]',
    desktopOnly: true
  },
  { channel: 'app:rebuildMenu', description: 'Rebuild native menu', desktopOnly: true },
  {
    channel: 'activity:clear',
    description: 'activity: clear',
    argsHint: '[{...}]',
    destructive: true
  },
  {
    channel: 'activity:openLogFolder',
    description: 'activity: open log folder',
    argsHint: '[{...}]',
    desktopOnly: true
  },
  {
    channel: 'activity:query',
    description: 'activity: query',
    argsHint: '[{...}]'
  },
  {
    channel: 'ai:applyGrokDefaults',
    description: 'ai: apply grok defaults',
    argsHint: '[{...}]'
  },
  {
    channel: 'ai:applyLlmPreset',
    description: 'ai: apply llm preset',
    argsHint: '[{...}]'
  },
  {
    channel: 'ai:probeChat',
    description: 'ai: probe chat',
    argsHint: '[{...}]'
  },
  {
    channel: 'ai:probeVideo',
    description: 'ai: probe video',
    argsHint: '[{...}]'
  },
  {
    channel: 'characters:aiFill',
    description: 'characters: ai fill',
    argsHint:
      '[{idea?, locale?, existingDraft?, storyId?, suggestFromStory?, segmentKeys?:["chapter:<id>","beat:<id>"], referenceImagePath?, referenceImagePaths?, promptTemplateId?}]'
  },
  {
    channel: 'characters:commitSheet',
    description: 'characters: commit sheet',
    argsHint: '[{...}]'
  },
  {
    channel: 'characters:generateIntroVideo',
    description:
      'DEPRECATED: use mediaGen character-intro + videoPrep:confirm. One-shot intro video.',
    argsHint: '[{...}]',
    deprecated: true
  },
  {
    channel: 'characters:generateSheet',
    description:
      'DEPRECATED: use mediaGen:extract/polish/generateImage (kind=character-sheet). Direct sheet gen.',
    argsHint: '[{...}]',
    deprecated: true
  },
  {
    channel: 'characters:generateSoul',
    description: 'characters: generate soul',
    argsHint: '[{...}]'
  },
  {
    channel: 'characters:importSoulMd',
    description: 'characters: import soul md',
    argsHint: '[{...}]'
  },
  {
    channel: 'characters:importSoulMdUrl',
    description: 'characters: import soul md url',
    argsHint: '[{...}]'
  },
  {
    channel: 'characters:readSoulContent',
    description: 'characters: read soul content',
    argsHint: '[{...}]'
  },
  {
    channel: 'characters:renderPhotoBook',
    description:
      'Stitch a character photo-book album: slideshow (ffmpeg), AI clip per still then concat (CLI), or concatOnly after GUI MediaGen clips. Stills stay in profileJson.photoBook.albums.',
    argsHint:
      '[{characterId, mode:"slideshow"|"ai-clips", albumId?, shotIds?, durationSeconds?, locale?, introTemplateId?, concatOnly?}]'
  },
  {
    channel: 'characters:suggestWardrobe',
    description: 'characters: suggest wardrobe',
    argsHint:
      '[{characterId?, storyId?, locale?, segmentKeys?:["chapter:<id>","beat:<id>"], ...}]'
  },
  {
    channel: 'characters:swapCostume',
    description:
      'DEPRECATED: use mediaGen costume-swap extract/polish/generateImage.',
    argsHint: '[{...}]',
    deprecated: true
  },
  {
    channel: 'characters:writeSoulContent',
    description: 'characters: write soul content',
    argsHint: '[{...}]'
  },
  {
    channel: 'costumes:aiFill',
    description: 'costumes: ai fill',
    argsHint:
      '[{idea?, locale?, existingDraft?, storyId?, suggestFromStory?, segmentKeys?:["chapter:<id>","beat:<id>"], promptTemplateId?}]'
  },
  {
    channel: 'costumes:generateDressed',
    description: 'costumes: generate dressed',
    argsHint: '[{...}]'
  },
  {
    channel: 'costumes:appendTryOnStill',
    description: 'costumes: append try-on still to costume gallery',
    argsHint: '[{costumeId, sourcePath, characterId?}]'
  },
  {
    channel: 'costumes:generateIntroVideo',
    description:
      'DEPRECATED: use mediaGen costume-intro + videoPrep:confirm.',
    argsHint: '[{...}]',
    deprecated: true
  },
  {
    channel: 'costumes:get',
    description: 'costumes: get',
    argsHint: '["id"]'
  },
  {
    channel: 'costumes:linkCharacter',
    description: 'costumes: link character',
    argsHint: '[{storyId, id...}]'
  },
  {
    channel: 'costumes:listForCharacter',
    description: 'costumes: list for character',
    argsHint: '["id"]'
  },
  {
    channel: 'costumes:setActive',
    description: 'costumes: set active',
    argsHint: '[{...}]'
  },
  {
    channel: 'costumes:unlinkCharacter',
    description: 'costumes: unlink character',
    argsHint: '[{storyId, id...}]',
    destructive: true
  },
  {
    channel: 'gateway:ensure',
    description: 'gateway: ensure',
    argsHint: '[{...}]'
  },
  {
    channel: 'gateway:installHints',
    description: 'gateway: install hints',
    argsHint: '[{...}]'
  },
  {
    channel: 'gateway:openAdmin',
    description: 'gateway: open admin',
    argsHint: '[{...}]',
    desktopOnly: true
  },
  {
    channel: 'gateway:status',
    description: 'gateway: status',
    argsHint: '[]'
  },
  {
    channel: 'generation:cancel',
    description: 'generation: cancel',
    argsHint: '[{...}]',
    destructive: true
  },
  {
    channel: 'generation:progress',
    description: 'generation: progress',
    argsHint: '[]'
  },
  {
    channel: 'generation:run',
    description: 'generation: run',
    argsHint:
      '[storyId, {onlyFailedVideos?, interactiveVideo?, locale?, promptTemplateId?, continuityMode?}]'
  },
  {
    channel: 'generation:runClip',
    description: 'generation: run clip',
    argsHint:
      '[storyId, entryId, {revisionPrompt?, continuityMode?, motionPriority?}]'
  },
  {
    channel: 'media:deleteExport',
    description: 'media: delete export',
    argsHint: '[{...}]'
  },
  {
    channel: 'media:discardSheetDraft',
    description: 'media: discard sheet draft',
    argsHint: '[{...}]',
    destructive: true
  },
  {
    channel: 'media:exportConcat',
    description: 'media: export concat',
    argsHint: '[{...}]'
  },
  {
    channel: 'media:exportFinal',
    description: 'media: export final',
    argsHint: '[{...}]'
  },
  {
    channel: 'media:exportPreflight',
    description: 'media: export preflight',
    argsHint: '[{...}]'
  },
  {
    channel: 'media:exportStoryboard',
    description: 'media: export storyboard',
    argsHint: '[{...}]'
  },
  {
    channel: 'media:importClip',
    description: 'media: import clip',
    argsHint: '[{...}]'
  },
  {
    channel: 'media:listExports',
    description: 'media: list exports',
    argsHint: '[{...}]'
  },
  {
    channel: 'media:openClip',
    desktopOnly: true,
    description: 'media: open clip',
    argsHint: '[{...}]'
  },
  {
    channel: 'media:pickBgm',
    description: 'media: pick bgm',
    argsHint: '[{...}]'
  },
  {
    channel: 'media:pickRefImage',
    description: 'media: pick ref image',
    argsHint: '[{...}]'
  },
  {
    channel: 'props:aiFill',
    description: 'props: ai fill',
    argsHint:
      '[{idea?, locale?, existingDraft?, storyId?, suggestFromStory?, segmentKeys?:["chapter:<id>","beat:<id>"], promptTemplateId?}]'
  },
  {
    channel: 'props:commitPlate',
    description: 'props: commit plate',
    argsHint: '[{...}]'
  },
  {
    channel: 'props:generateIntroVideo',
    description:
      'DEPRECATED: use mediaGen prop-intro + videoPrep:confirm.',
    argsHint: '[{...}]',
    deprecated: true
  },
  {
    channel: 'props:generatePlate',
    description:
      'DEPRECATED: use mediaGen prop-plate extract/polish/generateImage.',
    argsHint: '[{...}]',
    deprecated: true
  },
  {
    channel: 'actions:aiFill',
    description: 'actions: ai fill',
    argsHint:
      '[{idea?, locale?, existingDraft?, storyId?, suggestFromStory?, segmentKeys?:["chapter:<id>","beat:<id>"], promptTemplateId?}]'
  },
  {
    channel: 'actions:commitPlate',
    description: 'actions: commit plate',
    argsHint: '[{...}]'
  },
  {
    channel: 'actions:generateIntroVideo',
    description:
      'DEPRECATED: use mediaGen action-intro + videoPrep:confirm.',
    argsHint: '[{...}]',
    deprecated: true
  },
  {
    channel: 'actions:generatePlate',
    description:
      'DEPRECATED: use mediaGen action-plate extract/polish/generateImage.',
    argsHint: '[{...}]',
    deprecated: true
  },
  {
    channel: 'mediaGen:extract',
    description: 'mediaGen: extract material sections',
    argsHint:
      '[{kind, actionId?, characterId?, storyId?, entryId?, galleryIdentityPaths?, preferIdentityEdit?, continuityMode?, motionPriority?, advancedIdentity?, identityCollage?, lookPackId?, shotId?, sourceImagePath?, skipStillIfExists?, introTemplateId?, spatialPlayblastPath?, ...}]'
  },
  {
    channel: 'mediaGen:polish',
    description: 'mediaGen: multi-vision polish prompt',
    argsHint: '[{kind, includedSections, fallbackPrompt, ...}]'
  },
  {
    channel: 'mediaGen:generateImage',
    description: 'mediaGen: generate one image from polished prompt',
    argsHint:
      '[{kind, actionId?, polishedPrompt, editBasePath?, useIdentityEdit?, identityCollage?, lookPackId?, galleryIdentityPaths?, ...}]'
  },
  {
    channel: 'actions:linkStory',
    description: 'actions: link story',
    argsHint: '[{storyId, id...}]'
  },
  {
    channel: 'actions:unlinkStory',
    description: 'actions: unlink story',
    argsHint: '[{storyId, id...}]',
    destructive: true
  },
  {
    channel: 'scenes:aiFill',
    description: 'scenes: ai fill',
    argsHint:
      '[{idea?, locale?, existingDraft?, storyId?, suggestFromStory?, segmentKeys?:["chapter:<id>","beat:<id>"], promptTemplateId?}]'
  },
  {
    channel: 'scenes:commitPlate',
    description: 'scenes: commit plate',
    argsHint: '[{...}]'
  },
  {
    channel: 'scenes:copyGalleryFrom',
    description: 'scenes: copy gallery from',
    argsHint: '[{...}]'
  },
  {
    channel: 'scenes:generateIntroVideo',
    description:
      'DEPRECATED: use mediaGen scene-intro + videoPrep:confirm.',
    argsHint: '[{...}]',
    deprecated: true
  },
  {
    channel: 'scenes:generatePlate',
    description:
      'DEPRECATED: use mediaGen scene-plate extract/polish/generateImage.',
    argsHint: '[{...}]',
    deprecated: true
  },
  {
    channel: 'scenes:swapAtmosphere',
    description:
      'DEPRECATED: use mediaGen atmosphere-swap extract/polish/generateImage.',
    argsHint: '[{...}]',
    deprecated: true
  },
  {
    channel: 'souls:categories',
    description: 'souls: categories',
    argsHint: '[]'
  },
  {
    channel: 'souls:ensureIndex',
    description: 'souls: ensure index',
    argsHint: '[{...}]'
  },
  {
    channel: 'souls:get',
    description: 'souls: get',
    argsHint: '["id"]'
  },
  {
    channel: 'souls:list',
    description: 'souls: list',
    argsHint: '[]'
  },
  {
    channel: 'souls:searchLocal',
    description: 'souls: search local',
    argsHint: '[{...}]'
  },
  {
    channel: 'souls:suggestions',
    description: 'souls: suggestions',
    argsHint: '[{...}]'
  },
  {
    channel: 'spatial:attachRef',
    description: 'Attach a white-model playblast (PNG) to a timeline beat',
    argsHint:
      '[{storyId,entryId,playblastPath?,playblastPngBase64?,blocking?,usePlayblastAsFirstFrame?}]'
  },
  {
    channel: 'spatial:blenderStatus',
    description: 'Detect local Blender executable (BLENDER_PATH or PATH)',
    argsHint: '[]'
  },
  {
    channel: 'spatial:compileBeat',
    description: 'Compile an idm-spatial-package for a timeline beat (identity stills + clay playblast)',
    argsHint: '[{storyId,entryId,destDir?,blocking?,usePlayblastAsFirstFrame?}]'
  },
  {
    channel: 'spatial:generateMesh',
    description: 'Generate a textured-plane glTF proxy from an identity still (not production rigging)',
    argsHint: '[{storyId,entryId,entityType,entityId,imagePath?}]'
  },
  {
    channel: 'spatial:importPackage',
    description: 'Import an idm-spatial-package directory into a beat',
    argsHint: '[{storyId,entryId,packageDir}]'
  },
  {
    channel: 'stories:aiFillMeta',
    description: 'stories: ai fill meta',
    argsHint: '[{...}]'
  },
  {
    channel: 'stories:aiFillScript',
    description: 'stories: ai fill script',
    argsHint:
      '[{storyId, idea?, locale?, replace?, chapterIds?, promptTemplateId?}]'
  },
  {
    channel: 'stories:commitCover',
    description: 'stories: commit cover',
    argsHint: '[{...}]'
  },
  {
    channel: 'stories:generateCover',
    description: 'stories: generate cover',
    argsHint: '[{...}]'
  },
  {
    channel: 'stories:linkCharacter',
    description: 'stories: link character',
    argsHint: '[{storyId, id...}]'
  },
  {
    channel: 'stories:linkProp',
    description: 'stories: link prop',
    argsHint: '[{storyId, id...}]'
  },
  {
    channel: 'stories:linkScene',
    description: 'stories: link scene',
    argsHint: '[{storyId, id...}]'
  },
  {
    channel: 'stories:linkAction',
    description: 'stories: link action',
    argsHint: '[{storyId, id...}]'
  },
  {
    channel: 'stories:listCast',
    description: 'stories: list cast',
    argsHint: '["id"]'
  },
  {
    channel: 'stories:setCharacterCostume',
    description: 'stories: set character costume',
    argsHint: '[{...}]'
  },
  {
    channel: 'stories:unlinkCharacter',
    description: 'stories: unlink character',
    argsHint: '[{storyId, id...}]',
    destructive: true
  },
  {
    channel: 'stories:unlinkProp',
    description: 'stories: unlink prop',
    argsHint: '[{storyId, id...}]',
    destructive: true
  },
  {
    channel: 'stories:unlinkScene',
    description: 'stories: unlink scene',
    argsHint: '[{storyId, id...}]',
    destructive: true
  },
  {
    channel: 'stories:unlinkAction',
    description: 'stories: unlink action',
    argsHint: '[{storyId, id...}]',
    destructive: true
  },
  {
    channel: 'support:exportReport',
    description: 'support: export report',
    argsHint: '[{...}]'
  },
  {
    channel: 'timeline:clearEntryStill',
    description: 'timeline: clear entry still',
    argsHint: '[{...}]'
  },
  {
    channel: 'timeline:getAdvancedPrep',
    description: 'timeline: get advanced prep',
    argsHint: '[{...}]'
  },
  {
    channel: 'timeline:setCastPrep',
    description: 'timeline: set cast prep',
    argsHint: '[{...}]'
  },
  {
    channel: 'timeline:setMedia',
    description: 'timeline: set media',
    argsHint: '[{...}]'
  },
  {
    channel: 'videoPrep:confirm',
    description: 'videoPrep: confirm',
    argsHint:
      '[{kind:"timeline-clip"|"character-photoshoot-clip",storyId?,entryId?,characterId?,shotId?,stillPath,professionalPrompt}]'
  },
  {
    channel: 'videoPrep:create',
    description: 'videoPrep: create',
    argsHint: '[{...}]'
  },
  {
    channel: 'videoPrep:openFromStill',
    description: 'videoPrep: open from still',
    argsHint: '[{...}]'
  },
  {
    channel: 'videoPrep:regenStill',
    description: 'videoPrep: regen still',
    argsHint: '[{...}]'
  },
  {
    channel: 'webServer:generateToken',
    description: 'webServer: generate token',
    argsHint: '[{...}]',
    desktopOnly: true
  },
  {
    channel: 'webServer:start',
    description: 'webServer: start',
    argsHint: '[{...}]',
    desktopOnly: true
  },
  {
    channel: 'webServer:status',
    description: 'webServer: status',
    argsHint: '[]'
  },
  {
    channel: 'webServer:stop',
    description: 'webServer: stop',
    argsHint: '[{...}]',
    desktopOnly: true
  },
  {
    channel: 'media:previewTts',
    description: 'Synthesize short TTS voice preview audio clip',
    argsHint: '[{text, provider?, voiceId?, model?, speed?, emotion?}]'
  },
  {
    channel: 'stories:directorCopilot',
    description: 'AI Director Copilot script breakdown or batch shot revision',
    argsHint: '[{mode, storyId?, scriptText?, instruction?, locale?}]'
  },
  {
    channel: 'timeline:listTakes',
    description: 'List non-destructive video takes for a timeline shot',
    argsHint: '["storyId", "entryId"]'
  },
  {
    channel: 'timeline:selectTake',
    description: 'Pin a video take as active on a timeline shot',
    argsHint: '["storyId", "entryId", "takeId"]'
  },
  {
    channel: 'timeline:deleteTake',
    description: 'Delete one archived video take from a timeline shot',
    argsHint: '["storyId", "entryId", "takeId"]',
    destructive: true
  }
]

export const DESKTOP_CHANNEL_NAMES: string[] = [
  'activity:clear',
  'activity:getPath',
  'activity:openLogFolder',
  'activity:query',
  'activity:recent',
  'ai:applyGrokDefaults',
  'ai:applyLlmPreset',
  'ai:listModels',
  'ai:listSdModels',
  'ai:probeChat',
  'ai:probeVideo',
  'ai:status',
  'ai:testChat',
  'app:exportFullBackup',
  'app:getInfo',
  'app:importFullBackup',
  'app:rebuildMenu',
  'chapters:aiFill',
  'chapters:aiPolish',
  'chapters:create',
  'chapters:delete',
  'chapters:generateCast',
  'chapters:list',
  'chapters:reorder',
  'chapters:update',
  'characters:aiFill',
  'characters:commitSheet',
  'characters:create',
  'characters:delete',
  'characters:generateIntroVideo',
  'characters:generateSheet',
  'characters:generateSoul',
  'characters:get',
  'characters:importSoulMd',
  'characters:importSoulMdUrl',
  'characters:list',
  'characters:readSoulContent',
  'characters:renderPhotoBook',
  'characters:suggestWardrobe',
  'characters:swapCostume',
  'characters:update',
  'characters:writeSoulContent',
  'costumes:aiFill',
  'costumes:create',
  'costumes:delete',
  'costumes:generateDressed',
  'costumes:appendTryOnStill',
  'costumes:generateIntroVideo',
  'costumes:get',
  'costumes:linkCharacter',
  'costumes:list',
  'costumes:listForCharacter',
  'costumes:setActive',
  'costumes:unlinkCharacter',
  'costumes:update',
  'diagnostics:full',
  'gateway:ensure',
  'gateway:installHints',
  'gateway:openAdmin',
  'gateway:status',
  'generation:cancel',
  'generation:progress',
  'generation:run',
  'generation:runClip',
  'media:checkFfmpeg',
  'media:deleteExport',
  'media:discardSheetDraft',
  'mediaGen:extract',
  'mediaGen:generateImage',
  'mediaGen:polish',
  'media:exportConcat',
  'media:exportFinal',
  'media:exportPreflight',
  'media:exportStoryboard',
  'media:importClip',
  'media:listExports',
  'media:openClip',
  'media:pickBgm',
  'media:pickRefImage',
  'media:previewTts',
  'media:saveAs',
  'media:toPreviewUrl',
  'project:exportBackup',
  'project:importBackup',
  'props:aiFill',
  'props:commitPlate',
  'props:create',
  'props:delete',
  'props:generateIntroVideo',
  'props:generatePlate',
  'props:list',
  'props:update',
  'actions:aiFill',
  'actions:commitPlate',
  'actions:create',
  'actions:delete',
  'actions:generateIntroVideo',
  'actions:generatePlate',
  'actions:get',
  'actions:linkStory',
  'actions:list',
  'actions:unlinkStory',
  'actions:update',
  'comics:addPage',
  'comics:autoPaginate',
  'comics:deletePage',
  'comics:deletePageVideo',
  'comics:get',
  'comics:importToTimeline',
  'comics:setPageVideoPrimary',
  'comics:update',
  'comics:updatePage',
  'keyArt:addShot',
  'keyArt:deleteShot',
  'keyArt:deleteShotImage',
  'keyArt:get',
  'keyArt:setAsStoryCover',
  'keyArt:setShotImagePrimary',
  'keyArt:update',
  'keyArt:updateShot',
  'scenes:aiFill',
  'scenes:commitPlate',
  'scenes:copyGalleryFrom',
  'scenes:create',
  'scenes:delete',
  'scenes:generateIntroVideo',
  'scenes:generatePlate',
  'scenes:list',
  'scenes:swapAtmosphere',
  'scenes:update',
  'settings:get',
  'settings:set',
  'desktopNotify:show',
  'shell:openExternal',
  'shell:openPath',
  'shell:showItemInFolder',
  'souls:categories',
  'souls:ensureIndex',
  'souls:get',
  'souls:list',
  'souls:searchLocal',
  'souls:suggestions',
  'spatial:attachRef',
  'spatial:blenderStatus',
  'spatial:compileBeat',
  'spatial:generateMesh',
  'spatial:importPackage',
  'stories:aiFillMeta',
  'stories:aiFillScript',
  'stories:commitCover',
  'stories:create',
  'stories:delete',
  'stories:directorCopilot',
  'stories:generateCover',
  'stories:get',
  'stories:linkCharacter',
  'stories:linkProp',
  'stories:linkScene',
  'stories:linkAction',
  'stories:list',
  'stories:listCast',
  'stories:seedDemo',
  'stories:setCharacterCostume',
  'stories:unlinkCharacter',
  'stories:unlinkProp',
  'stories:unlinkScene',
  'stories:unlinkAction',
  'stories:update',
  'support:exportReport',
  'timeline:clearEntryStill',
  'timeline:create',
  'timeline:delete',
  'timeline:deleteTake',
  'timeline:getAdvancedPrep',
  'timeline:list',
  'timeline:listTakes',
  'timeline:reorder',
  'timeline:selectTake',
  'timeline:setCastPrep',
  'timeline:setMedia',
  'timeline:update',
  'updates:check',
  'updates:checkNpm',
  'updates:download',
  'updates:install',
  'updates:openReleasePage',
  'updates:status',
  'videoPrep:confirm',
  'videoPrep:create',
  'videoPrep:openFromStill',
  'videoPrep:regenStill',
  'webServer:generateToken',
  'webServer:start',
  'webServer:status',
  'webServer:stop'
]

export function specFor(channel: string): ChannelSpec {
  const found = CORE_CHANNELS.find((c) => c.channel === channel)
  if (found) return found
  return {
    channel,
    description: `Invoke channel ${channel}`,
    argsHint: '[...args]'
  }
}

export function toOpenAiTools(
  channels: string[]
): Array<{
  type: 'function'
  function: {
    name: string
    description: string
    parameters: Record<string, unknown>
  }
}> {
  return channels.map((ch) => {
    const s = specFor(ch)
    const name = ch.replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 64)
    return {
      type: 'function' as const,
      function: {
        name: name.startsWith('idm_') ? name : `idm_${name}`,
        description: `${s.description} (channel: ${ch})`,
        parameters: {
          type: 'object',
          properties: {
            args: {
              type: 'array',
              description: `Arguments for ${ch}. Hint: ${s.argsHint || '[]'}`,
              items: {}
            }
          },
          required: []
        }
      }
    }
  })
}
