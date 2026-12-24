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
    BODIES.forEach((b, body) => {
      if (body % of !== shard) return
      it(`${b.from}${b.mirrored ? ' mirrored' : ''}: features on the plate, status shapes in frame and off the plate`, () => {
        const ch = breed({ mood: 0, eyes: body % EYES.length, mouth: (body * 2) % MOUTHS.length, body, trim: (body * 3) % TRIMS.length, palette: 0 })
        expect(plateViolations(ch, { step: 0.9, tMax: 5 }).slice(0, 5)).toEqual([])
        expect(tearViolations(ch).slice(0, 5)).toEqual([])
        expect(statusViolations(ch).slice(0, 5)).toEqual([])
      }, 60_000)
    })
  })
}
