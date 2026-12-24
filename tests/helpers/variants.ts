import { describe, expect, it } from 'vitest'
import { breed } from '../../src/engine/breed'
import { BODIES, EYES, MOUTHS, TRIMS } from '../../src/engine/traits'
import { plateViolations, statusViolations, tearViolations } from './geo'

/**
 * The family's own geometry rules on generated avatars. Every outline is
 * tried with rotating eyes, mouths and trims, so each entry of every list is
 * covered several times. Split into shards that run in parallel.
 */
export function geometrySuite(shard: number, of: number) {
  describe(`variants keep the family's geometry rules (${shard + 1}/${of})`, () => {
    if (shard === 0) {
      it('strides cover every eye, mouth and trim across the body list', () => {
        const eyes = new Set(BODIES.map((_, b) => b % EYES.length))
        const mouths = new Set(BODIES.map((_, b) => (b * 2) % MOUTHS.length))
        const trims = new Set(BODIES.map((_, b) => (b * 4) % TRIMS.length))
        expect([eyes.size, mouths.size, trims.size]).toEqual([EYES.length, MOUTHS.length, TRIMS.length])
      })
    }
    BODIES.forEach((b, body) => {
      if (body % of !== shard) return
      it(`${b.from}${b.mirrored ? ' mirrored' : ''}: features on the plate, status shapes in frame and off the plate`, () => {
        const ch = breed({ mood: 0, eyes: body % EYES.length, mouth: (body * 2) % MOUTHS.length, body, trim: (body * 4) % TRIMS.length, palette: 0 })
        expect(plateViolations(ch, { step: 0.9, tMax: 5 }).slice(0, 5)).toEqual([])
        expect(tearViolations(ch).slice(0, 5)).toEqual([])
        expect(statusViolations(ch).slice(0, 5)).toEqual([])
      }, 60_000)
    })
  })
}
