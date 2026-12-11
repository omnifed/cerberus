import { describe, test, expect } from 'bun:test'
import {
  changesetMarkdown,
  dependencyChanges,
  diffDependencies,
  resolveSpecifier,
  runtimeDependencies,
} from 'scripts/src/dependency-changeset/diff.mjs'

const workspace = (ark: string) => ({
  catalog: { lodash: '^4.0.0' },
  catalogs: {
    ark: { '@ark-ui/react': ark },
    types: { '@types/node': '^26.0.0' },
  },
})

describe('resolveSpecifier', () => {
  test('reads named and default catalogs', () => {
    const ws = workspace('^5.40.3')
    expect(resolveSpecifier('@ark-ui/react', 'catalog:ark', ws)).toBe('^5.40.3')
    expect(resolveSpecifier('lodash', 'catalog:', ws)).toBe('^4.0.0')
    expect(resolveSpecifier('lodash', 'catalog:default', ws)).toBe('^4.0.0')
  })

  test('leaves plain ranges alone', () => {
    expect(resolveSpecifier('x', '^1.0.0', {})).toBe('^1.0.0')
  })
})

describe('runtimeDependencies', () => {
  test('skips workspace links, dev dependencies and private packages', () => {
    const pkg = {
      dependencies: {
        '@ark-ui/react': 'catalog:ark',
        '@cerberus/x': 'workspace:*',
      },
      devDependencies: { '@types/node': 'catalog:types' },
    }
    expect(runtimeDependencies(pkg, workspace('^5.40.0'))).toEqual({
      '@ark-ui/react': '^5.40.0',
    })
    expect(
      runtimeDependencies({ ...pkg, private: true }, workspace('^5.40.0')),
    ).toEqual({})
  })
})

describe('diffDependencies', () => {
  test('reports added, removed and changed', () => {
    expect(diffDependencies({ a: '1', b: '1' }, { b: '2', c: '1' })).toEqual([
      { name: 'a', from: '1', to: null },
      { name: 'b', from: '1', to: '2' },
      { name: 'c', from: null, to: '1' },
    ])
  })
})

describe('dependencyChanges', () => {
  const pkg = (name: string, extra = {}) => ({
    name,
    dependencies: { '@ark-ui/react': 'catalog:ark' },
    ...extra,
  })
  const packages = {
    '@cerberus-design/react': pkg('@cerberus-design/react'),
    docs: pkg('docs', { private: true }),
  }

  test('a catalog bump changes the packages that ship it', () => {
    const changes = dependencyChanges(
      { workspace: workspace('^5.40.0'), packages },
      { workspace: workspace('^5.40.3'), packages },
    )
    expect(changes).toEqual({
      '@cerberus-design/react': [
        { name: '@ark-ui/react', from: '^5.40.0', to: '^5.40.3' },
      ],
    })
  })

  test('no changes, and new packages have no baseline', () => {
    const before = { workspace: workspace('^5.40.0'), packages: {} }
    expect(
      dependencyChanges(before, { workspace: workspace('^5.40.3'), packages }),
    ).toEqual({})
  })
})

describe('changesetMarkdown', () => {
  test('null when nothing changed', () => {
    expect(changesetMarkdown({}, 'v2.0.0')).toBeNull()
  })

  test('one patch entry per package, deduplicated lines', () => {
    const change = { name: '@ark-ui/react', from: '^5.40.0', to: '^5.40.3' }
    const md = changesetMarkdown(
      {
        '@cerberus/panda-preset': [change],
        '@cerberus-design/react': [change],
      },
      'v2.0.0',
    )
    expect(md).toBe(
      [
        '---',
        "'@cerberus-design/react': patch",
        "'@cerberus/panda-preset': patch",
        '---',
        '',
        'Dependency updates since v2.0.0:',
        '',
        '- Update `@ark-ui/react` from `^5.40.0` to `^5.40.3`.',
        '',
      ].join('\n'),
    )
  })
})
