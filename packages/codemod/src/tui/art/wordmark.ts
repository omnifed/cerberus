/**
 * The 3D dot wordmark ("cerberus" in Poppins ExtraBold, 4 rows, depth 5),
 * baked so the runtime needs no font or SVG renderer. Three grids of the
 * same size: the braille characters, each cell's color as an index into
 * `palette` (`.` for none), and whether it is the letter face (`f`) or
 * its extruded side (`s`).
 *
 * Generated once from the approved prototype (#2896). This file is the
 * source of truth now; the generator was deleted with the prototype:
 * `git show 44cb75b1:packages/codemod/prototype/art/wordmark.mjs`.
 */
export const WORDMARK = {
  palette: [
    '#f8e0c0',
    '#f5cf9f',
    '#f6d4a8',
    '#f6d5aa',
    '#f6d7ae',
    '#f5d0a1',
    '#f7d8b0',
    '#f7d9b3',
    '#765326',
    '#5f431e',
    '#f6d6ab',
    '#f5d1a3',
    '#f6d6ad',
    '#f5d2a5',
    '#533a1a',
    '#f2c386',
    '#f4ca93',
    '#684921',
    '#573d1c',
    '#6a4b22',
    '#473217',
    '#f2c181',
    '#f2c183',
    '#f1be7d',
    '#f3c68c',
    '#f2c284',
    '#634620',
    '#704f24',
    '#f2c487',
    '#f1bc78',
    '#4f3719',
    '#2f210f',
    '#efb263',
    '#eeb162',
    '#eeb05f',
    '#edaa54',
    '#edac57',
    '#eeaf5d',
    '#efb264',
    '#593e1c',
    '#3b2913',
    '#664821',
    '#6e4e23',
    '#eeae5b',
    '#efb365',
    '#edad59',
    '#efb366',
    '#eca64b',
    '#644720',
    '#725024',
  ],
  chars: [
    '  ⣀⣀⣀⡀    ⣀⣀⣀⣀⣀  ⢀⣀⣀⣀⣀⡀   ⣀⣀⣀⣀⣀⡀   ⣀⣀⣀⣀⣀  ⢀⣀⣀⣀⣀⡀   ⣀⣀  ⢀⣀⣀   ⣀⣀⣀⣀    ',
    '⣠⣾⣿⠿⠿⣿⣷⡄  ⣿⣿⠟⠛⠛⢰⠄⢸⣿⡿⠿⢿⣿⣦⢀ ⣿⣿⡟⠻⣿⣿⡆⢄ ⣿⣿⠟⠛⠛⢰⢄⢸⣿⡿⠿⢿⣿⣆⢀ ⣿⣿⢰⠄⢸⣿⣿⢰⠄⣾⣿⡟⠻⣿⣷⢀  ',
    '⣿⣿⠁⢼⠕⠈⠉⠁⠝⠄⣿⣿⣶⣶⡆⢁⠁⢸⣿⣧⣤⣼⣿⠟⢸⠅⣿⣿⣷⣶⣿⣟⠁⢵⠅⣿⣿⣶⣶⡆⢁⠁⢸⣿⣧⣤⣼⣿⠏⢴⠅⣿⣿⢸⠕⢸⣿⣿⢸⢅⠻⢿⣿⣶⣤⣀⠘⠕⠄',
    '⢿⣿⣧⣀⣠⣶⣶⡆⢁⠁⣿⣿⣁⣀⣀⠑⠅⢸⣿⡏⢿⣿⣇⢸⠝⠅⣿⣿⣇⣈⣹⣿⡇⢥⠁⣿⣿⣁⣀⣀⠙⠅⢸⣿⡏⢿⣿⣇⢘⠕⠅⣿⣿⣆⣀⣼⣿⡟⢸⠅⣤⣤⣌⢙⣿⣿⠆⢄ ',
    ' ⠙⠿⠿⠿⠟⠋⢴⠝⠅⠿⠿⠿⠿⠿⢰⠄⠸⠿⠇⢄⠻⠿⠦⢁ ⠿⠿⠿⠿⠿⠟⠁⢵⠅⠿⠿⠿⠿⠿⢰⢄⠸⠿⠇⠈⠿⠿⠆⢅ ⠈⠻⠿⠿⠿⠛⢰⠝⠅⠈⠻⠿⠿⠿⠋⢼⢕⠅',
    '   ⠉⠙⠝⠝⠅⠁⠁ ⠉⠙⠝⠝⠝⠕⠅⠈⠙⠝⠅⠈⠙⠝⠕⠄⠉⠙⠝⠝⠝⠝⠅⠁ ⠉⠙⠝⠝⠝⠕⠅⠈⠙⠕⠅⠉⠙⠕⠅  ⠈⠙⠝⠝⠕⠅⠁  ⠈⠙⠝⠝⠕⠅⠁',
  ],
  colors: [
    '..0000....00000..000000...000000...00000..000000...00..000...0000....',
    '12344325..336778933a4a3b9.33c633d9.336778e33a4a3b9.33893338923c6328..',
    'ffghigggjkfflllekffmnmfo89ffplffgqkfflllekffmnmforeff8ifff8iosflnt8uv',
    'wxyzABBBkvxxBzzjkxxCwxyjDExxyBxxx9vxxBzzFkxxCwxyGiExxHzyxI89JJBKxxx9.',
    '.LLLLLLrMkLLLLL89LLLjLLLe.LLLLLLLqkLLLLL8eLLLLLLLi.LLLLLL8MkLLLLLLNDE',
    '...8FDeEkv.8FDDDkv8FeE8FDkv8FDDDeEv.8FDDDkv8FuE8FuE..8FDDkEv..8FDDkEv',
  ],
  faces: [
    '..ffff....fffff..ffffff...ffffff...fffff..ffffff...ff..fff...ffff....',
    'ffffffff..fffffssfffffffs.fffffffs.fffffssfffffffs.ffssfffssffffffs..',
    'fffssfffssfffffssfffffffssfffffffssfffffssfffffffssffssfffssffffffsss',
    'ffffffffssfffffssffffffsssfffffffssfffffssffffffsssfffffffssfffffffs.',
    '.ffffffsssfffffssfffsfffs.fffffffssfffffssfffffffs.ffffffsssffffffsss',
    '...sssssss.ssssssssssssssssssssssss.sssssssssssssss..sssssss..sssssss',
  ],
}

/** Digits of the `colors` grid, in palette order. */
export const PALETTE_DIGITS =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
