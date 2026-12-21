/**
 * What v1.9.0 styled with each recipe variant, read from its source without
 * running it: the slot each primitive applied (`withSlotRecipe(Ark.X, 'slot')`,
 * or none for `withNoRecipe`), and the slots each slot recipe variant styles.
 * Part of the v1.9.0 snapshot (`v1-snapshot.ts`).
 */
import jscodeshift from 'jscodeshift'

const j = jscodeshift.withParser('tsx')

export interface V1Primitive {
  /** The recipe `createCerberusPrimitive` got (`null`: none). */
  recipe: string | null
  /** The slot it styled with its own variants (`null`: `withNoRecipe`). */
  slot: string | null
}

export interface V1RecipeVariant {
  /** The slots any value styles, sorted. */
  slots: string[]
  default?: string
}

const keyName = (key: any): string =>
  key.type === 'Identifier' ? key.name : String(key.value)

/** An object literal's properties, refusing spreads: the snapshot must be exact. */
function properties(node: any, where: string): any[] {
  if (node?.type !== 'ObjectExpression') {
    throw new Error(`${where}: not an object literal`)
  }
  for (const p of node.properties) {
    if (p.type !== 'ObjectProperty' && p.type !== 'Property') {
      throw new Error(
        `${where}: a spread or method, which this reader can't follow`,
      )
    }
  }
  return node.properties
}

/** Whether a slot's styles in a variant value are empty (`{}`). */
const isEmpty = (node: any) =>
  node.type === 'ObjectExpression' && node.properties.length === 0

/**
 * `export const X = withSlotRecipe(Ark.Y, 'slot')`, `withNoRecipe(…)`, and
 * aliases (`export const DialogProvider = DialogRoot`), from a v1
 * `components/<folder>/primitives.tsx`.
 */
export function readPrimitives(source: string): Record<string, V1Primitive> {
  const root = j(source)
  let recipe: string | null = null
  root
    .find(j.CallExpression, { callee: { name: 'createCerberusPrimitive' } })
    .forEach((p: any) => {
      const [arg] = p.node.arguments
      recipe = arg?.type === 'Identifier' ? arg.name : null
    })
  const out: Record<string, V1Primitive> = {}
  root.find(j.ExportNamedDeclaration).forEach((p: any) => {
    const decl = p.node.declaration
    if (decl?.type !== 'VariableDeclaration') return
    for (const d of decl.declarations) {
      if (d.id.type !== 'Identifier' || !d.init) continue
      const init = d.init
      if (init.type === 'Identifier' && out[init.name]) {
        out[d.id.name] = out[init.name]
        continue
      }
      if (init.type !== 'CallExpression') continue
      const callee = init.callee.type === 'Identifier' ? init.callee.name : ''
      if (callee === 'withNoRecipe') {
        out[d.id.name] = { recipe, slot: null }
      } else if (callee === 'withSlotRecipe') {
        const slot = init.arguments[1]
        out[d.id.name] = {
          recipe,
          slot: slot?.type === 'StringLiteral' ? slot.value : null,
        }
      }
    }
  })
  return out
}

/** Every `defineSlotRecipe({ … })` a v1 `recipes/slots/<file>.ts` exports. */
export function readSlotRecipes(
  source: string,
  file: string,
): Record<string, Record<string, V1RecipeVariant>> {
  const out: Record<string, Record<string, V1RecipeVariant>> = {}
  j(source)
    .find(j.VariableDeclarator)
    .forEach((p: any) => {
      const call = p.node.init
      if (
        call?.type !== 'CallExpression' ||
        call.callee.name !== 'defineSlotRecipe' ||
        p.node.id.type !== 'Identifier'
      ) {
        return
      }
      const name = p.node.id.name
      const config = properties(call.arguments[0], `${file} ${name}`)
      const prop = (key: string) =>
        config.find((c: any) => keyName(c.key) === key)?.value
      const variants = prop('variants')
      if (!variants) return
      const defaults = prop('defaultVariants')
      const defaultOf = (key: string) => {
        if (!defaults) return undefined
        const value = properties(defaults, `${file} ${name} defaults`).find(
          (d: any) => keyName(d.key) === key,
        )?.value
        return value?.type === 'StringLiteral' ? value.value : undefined
      }
      const recipe: Record<string, V1RecipeVariant> = {}
      for (const variant of properties(variants, `${file} ${name} variants`)) {
        const key = keyName(variant.key)
        const slots = new Set<string>()
        for (const value of properties(
          variant.value,
          `${file} ${name}.${key}`,
        )) {
          const where = `${file} ${name}.${key}.${keyName(value.key)}`
          for (const slot of properties(value.value, where)) {
            if (!isEmpty(slot.value)) slots.add(keyName(slot.key))
          }
        }
        recipe[key] = { slots: [...slots].sort(), default: defaultOf(key) }
      }
      out[name] = recipe
    })
  return out
}
