/** Stands in for `react/jsx-runtime` in the zero-dependency bundle: elements are plain data for `toMarkup`. */
export const Fragment = Symbol.for('react.fragment')
export const jsx = (type: unknown, props: unknown, key?: unknown) => ({ type, props, key })
export const jsxs = jsx
