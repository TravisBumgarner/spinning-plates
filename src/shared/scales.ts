/** Every step is the same lightness across colors (OKLCH), so a theme can swap hues and keep its contrast. */
export const SCALES = {
  stone: {
    50: '#f8f7f6',
    100: '#efeeec',
    200: '#dfdeda',
    300: '#cac7c1',
    400: '#aeaaa3',
    500: '#918d86',
    600: '#76736b',
    700: '#5e5a54',
    800: '#46433e',
    900: '#312f2b',
    950: '#1d1c19',
  },
  indigo: {
    50: '#f5f7ff',
    100: '#e9eeff',
    200: '#d3ddff',
    300: '#b4c5ff',
    400: '#91a6f5',
    500: '#7287dc',
    600: '#596cbe',
    700: '#44549d',
    800: '#313e79',
    900: '#222b56',
    950: '#131935',
  },
  teal: {
    50: '#effafb',
    100: '#ddf3f6',
    200: '#bee7eb',
    300: '#93d4dc',
    400: '#63bbc4',
    500: '#349ea9',
    600: '#04828d',
    700: '#036770',
    800: '#024d54',
    900: '#00363b',
    950: '#002124',
  },
  ochre: {
    50: '#fef6ed',
    100: '#fbecd8',
    200: '#f4d9b5',
    300: '#e9c087',
    400: '#d4a054',
    500: '#b98122',
    600: '#9a6700',
    700: '#7b5100',
    800: '#5c3c01',
    900: '#422900',
    950: '#281801',
  },
  clay: {
    50: '#fff5f2',
    100: '#ffe9e3',
    200: '#ffd3c5',
    300: '#ffb29a',
    400: '#f08c6d',
    500: '#d66a48',
    600: '#b74e2c',
    700: '#963919',
    800: '#73270d',
    900: '#521b09',
    950: '#320f05',
  },
  plum: {
    50: '#fef4fb',
    100: '#fbe8f6',
    200: '#f4d2eb',
    300: '#e8b5db',
    400: '#d293c4',
    500: '#b773a8',
    600: '#9a598c',
    700: '#7d4371',
    800: '#5f3056',
    900: '#43213c',
    950: '#291324',
  },
  moss: {
    50: '#f3faf2',
    100: '#e6f3e3',
    200: '#cee6c9',
    300: '#afd4a6',
    400: '#8bba81',
    500: '#6a9d5f',
    600: '#508245',
    700: '#3b6831',
    800: '#2a4e22',
    900: '#1d3717',
    950: '#10210c',
  },
} as const

export type ScaleName = keyof typeof SCALES
export type Step = keyof (typeof SCALES)[ScaleName]
export type ColorToken = `${ScaleName}-${Step}` | 'white'

export const resolveColor = (token: ColorToken): string => {
  if (token === 'white') return '#ffffff'
  const [name, step] = token.split('-') as [ScaleName, `${Step}`]
  return SCALES[name][step]
}
