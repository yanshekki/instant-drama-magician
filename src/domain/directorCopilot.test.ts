import { describe, expect, it } from 'vitest'
import {
  buildBreakdownCopilotMessages,
  buildFallbackBreakdownPlan,
  buildReviseCopilotMessages,
  extractFirstJsonObject,
  formatCopilotBeatDialogue,
  parseBreakdownCopilotResponse,
  parseReviseCopilotResponse
} from './directorCopilot'

describe('directorCopilot domain', () => {
  it('extracts fenced and raw JSON objects safely', () => {
    expect(extractFirstJsonObject('')).toBeNull()
    expect(extractFirstJsonObject('no braces here')).toBeNull()
    expect(extractFirstJsonObject('{broken')).toBeNull()
    expect(extractFirstJsonObject('{bad: json}')).toBeNull()
    expect(extractFirstJsonObject('{"arr":true}')).toEqual({ arr: true })
    expect(extractFirstJsonObject('[1,2,3]')).toBeNull()
    expect(
      extractFirstJsonObject('```json\n{"title":"Neon Rain"}\n```')
    ).toEqual({ title: 'Neon Rain' })
    expect(
      extractFirstJsonObject('Sure! Here is JSON: {"ok":true} Thanks!')
    ).toEqual({ ok: true })
  })

  it('builds breakdown messages and parses full + fallback plans', () => {
    const msgs916 = buildBreakdownCopilotMessages({
      scriptText: '阿琳走進雨夜便利店。\n店員遞過一封神秘信件。',
      locale: 'zh-HK',
      targetBeats: 6,
      aspectRatio: '9:16'
    })
    expect(msgs916[0]?.content).toContain('9:16 vertical short-drama')

    const msgs169 = buildBreakdownCopilotMessages({
      scriptText: 'Scene one',
      aspectRatio: '16:9'
    })
    expect(msgs169[0]?.content).toContain('16:9 cinema')

    const fullJson = JSON.stringify({
      title: '雨夜來信',
      styleNote: 'Cyberpunk neon rain',
      characters: [
        null,
        { name: '' },
        {
          name: '阿琳',
          description: '女偵探',
          appearance: '短髮風衣',
          costume: '深藍風衣',
          gender: 'female'
        }
      ],
      scenes: [
        null,
        { title: '' },
        {
          title: '街角便利店',
          description: '深夜玻璃窗反光',
          mood: 'Tense',
          lighting: 'Neon cyan'
        }
      ],
      props: [null, { name: '' }, { name: '火漆信封', description: '紅色火漆印' }],
      beats: [
        null,
        { dialogue: '' },
        {
          shotTitle: '推門進店',
          durationSec: 6,
          characterName: '阿琳',
          sceneTitle: '街角便利店',
          propName: '火漆信封',
          camera: 'Close-up push-in',
          action: '收起雨傘看向櫃檯',
          dialogue: '「這封信是誰留下的？」'
        },
        {
          shotTitle: '特寫信封',
          durationSec: 99,
          action: '手指觸碰火漆印',
          dialogue: ''
        }
      ]
    })
    const plan = parseBreakdownCopilotResponse(fullJson, 'fallback')
    expect(plan.title).toBe('雨夜來信')
    expect(plan.characters).toHaveLength(1)
    expect(plan.scenes).toHaveLength(1)
    expect(plan.props).toHaveLength(1)
    expect(plan.beats).toHaveLength(2)
    expect(plan.beats[1]?.durationSec).toBe(15) // clamped

    expect(formatCopilotBeatDialogue(plan.beats[0]!)).toContain(
      '[Close-up push-in]'
    )
    expect(
      formatCopilotBeatDialogue({
        shotTitle: 'S1',
        durationSec: 4,
        action: 'Same text',
        dialogue: 'Same text'
      })
    ).toBe('Same text')

    // Empty beats falls back deterministically
    const emptyBeats = parseBreakdownCopilotResponse(
      '{"title":"Empty","beats":[]}',
      '第一幕：天台對峙\n第二幕：真相大白'
    )
    expect(emptyBeats.beats).toHaveLength(2)

    const emptyFallback = buildFallbackBreakdownPlan('')
    expect(emptyFallback.beats).toHaveLength(1)

    const corrupt = parseBreakdownCopilotResponse('not json', '單行劇本')
    expect(corrupt.beats[0]?.dialogue).toBe('單行劇本')

    const nonArrayBeats = parseBreakdownCopilotResponse(
      '{"title":"T","beats":"bad"}',
      '備用分鏡'
    )
    expect(nonArrayBeats.beats[0]?.dialogue).toBe('備用分鏡')
  })

  it('builds revise messages and validates entryIds in patches', () => {
    const msgs = buildReviseCopilotMessages({
      instruction: '改為特寫鏡頭',
      entries: [
        { id: 'e1', index: 1, dialogue: '你好', durationSec: 5 },
        { id: 'e2', index: 2, dialogue: '', durationSec: 4 }
      ]
    })
    expect(msgs[1]?.content).toContain('entryId="e1"')

    const valid = new Set(['e1', 'e2'])
    expect(parseReviseCopilotResponse('bad', valid)).toEqual({
      summary: '',
      patches: []
    })
    expect(parseReviseCopilotResponse('{"summary":123}', valid)).toEqual({
      summary: '',
      patches: []
    })

    const res = parseReviseCopilotResponse(
      JSON.stringify({
        summary: '已將第 1 鏡改為雨夜特寫',
        patches: [
          null,
          { entryId: 'unknown', dialogue: 'x' },
          { entryId: 'e1', dialogue: '[特寫] 你好！', durationSec: 'bad', reason: '強化張力' },
          { entryId: 'e2', dialogue: '快步離開' }
        ]
      }),
      valid
    )
    expect(res.summary).toBe('已將第 1 鏡改為雨夜特寫')
    expect(res.patches).toEqual([
      {
        entryId: 'e1',
        dialogue: '[特寫] 你好！',
        durationSec: 5,
        reason: '強化張力'
      },
      {
        entryId: 'e2',
        dialogue: '快步離開'
      }
    ])
  })
})
