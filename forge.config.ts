import { cp } from 'node:fs/promises'
import path from 'node:path'
import { MakerZIP } from '@electron-forge/maker-zip'
import { VitePlugin } from '@electron-forge/plugin-vite'
import { PublisherGithub } from '@electron-forge/publisher-github'
import type { ForgeConfig } from '@electron-forge/shared-types'
import { z } from 'zod'

const BOARD_TYPE = 'com.travisbumgarner.spinning-plates.board'

// Signing and notarizing take minutes, so local builds skip both.
const signing =
  process.env.SHOULD_APPLE_SIGN === '1'
    ? z
        .object({
          APPLE_IDENTITY: z.string().min(1),
          APPLE_ID: z.string().min(1),
          APPLE_PASSWORD: z.string().min(1),
          APPLE_TEAM_ID: z.string().min(1),
        })
        .parse(process.env)
    : null

const config: ForgeConfig = {
  packagerConfig: {
    // A program inside the archive cannot be run, and node-pty needs to run its helper.
    asar: { unpack: '**/node_modules/node-pty/**' },
    icon: 'public/icons/icon',
    // Makes Finder open .plates files with this app.
    extendInfo: {
      UTExportedTypeDeclarations: [
        {
          UTTypeIdentifier: BOARD_TYPE,
          UTTypeDescription: 'Spinning Plates board',
          UTTypeConformsTo: ['public.json'],
          UTTypeTagSpecification: { 'public.filename-extension': ['plates'] },
        },
      ],
      CFBundleDocumentTypes: [
        {
          CFBundleTypeName: 'Spinning Plates board',
          CFBundleTypeRole: 'Editor',
          LSHandlerRank: 'Owner',
          LSItemContentTypes: [BOARD_TYPE],
        },
      ],
    },
    ...(signing && {
      osxSign: {
        identity: signing.APPLE_IDENTITY,
        optionsForFile: () => ({ hardenedRuntime: true, entitlements: 'entitlements.plist' }),
      },
      osxNotarize: {
        appleId: signing.APPLE_ID,
        appleIdPassword: signing.APPLE_PASSWORD,
        teamId: signing.APPLE_TEAM_ID,
      },
    }),
  },
  hooks: {
    // The Vite plugin ships only bundled code, and node-pty cannot be bundled.
    packageAfterCopy: async (_config, buildPath, _version, platform, arch) => {
      const parts = ['package.json', 'lib', path.join('prebuilds', `${platform}-${arch}`)]
      const [from, to] = [__dirname, buildPath].map((root) =>
        path.join(root, 'node_modules', 'node-pty'),
      )
      await Promise.all(
        parts.map((part) => cp(path.join(from, part), path.join(to, part), { recursive: true })),
      )
    },
  },
  // Auto-update on macOS downloads the zip, not a dmg.
  makers: [new MakerZIP({}, ['darwin'])],
  publishers: [
    new PublisherGithub({
      repository: { owner: 'travisbumgarner', name: 'spinning-plates' },
      draft: false,
    }),
  ],
  plugins: [
    new VitePlugin({
      build: [
        { entry: 'src/main/main.ts', config: 'vite.main.config.ts', target: 'main' },
        { entry: 'src/main/preload.ts', config: 'vite.preload.config.ts', target: 'preload' },
      ],
      renderer: [{ name: 'main_window', config: 'vite.renderer.config.ts' }],
    }),
  ],
}

export default config
