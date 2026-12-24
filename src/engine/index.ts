/**
 * jojo-avatar-engine: an agent id in, a Jojo out. Zero dependencies.
 *
 * The public types are written by hand in packages/avatar-engine/index.d.ts;
 * tests/engine-types.ts keeps the two in step.
 */
export {
  createJojoAvatar, isJojoCode, JOJO_CLASSICS, JOJO_FAMILY, JOJO_STATES, JOJO_VARIANTS, JOJO_VARIANTS_2, renderJojoPng, renderJojoSvg, resolveJojo,
} from './core'
