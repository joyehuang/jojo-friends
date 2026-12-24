// Compile-time only: the hand-written declarations of the package describe the real module.
import * as engine from '../src/engine'
import type * as Declared from '../packages/avatar-engine/index'

export const matches: typeof Declared = engine
// and nothing is exported without being declared
export const declared: Record<keyof typeof engine, unknown> = engine as typeof Declared
