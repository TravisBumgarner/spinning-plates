import path from 'node:path'

/** Matches `paths` in tsconfig.json. */
export const alias = { '@': path.resolve(__dirname, 'src') }
