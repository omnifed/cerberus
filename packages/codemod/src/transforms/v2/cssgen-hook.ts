/**
 * Panda v1 replaced the CSS with whatever a `cssgen:done` hook returned.
 * Panda v2 calls the hook and ignores what it returns, without a warning, so
 * a hook that rewrites the CSS stops working. One that only reads it (a log,
 * a file it writes) still works and isn't flagged.
 */
import type { ASTPath } from 'jscodeshift'
import { guide } from '../../guide'
import {
  isMember,
  lineOf,
  memberName,
  propertyKey,
  unwrap,
  type JsTransformApi,
} from '../js'

export const CSSGEN_SECTION = 'the-cssgendone-hook'

const isFunction = (node: any) =>
  node?.type === 'ArrowFunctionExpression' ||
  node?.type === 'FunctionExpression' ||
  node?.type === 'FunctionDeclaration' ||
  node?.type === 'ObjectMethod'

/** Calls made for what they do: `console.log(…)`, `writeFile(…)`. */
const SIDE_EFFECT =
  /^(?:log|info|warn|error|debug|trace|(?:write|append|copy|save|upload|send|emit|report|record|track|measure|check|validate|notify)[A-Z]?\w*)$/

/** Whether a returned expression can be CSS. */
function isValue(node: any): boolean {
  const value = unwrap(node)
  if (!value) return false
  switch (value.type) {
    case 'NullLiteral':
    case 'BooleanLiteral':
      return false
    case 'Identifier':
      // `return content` hands back the CSS it got
      return value.name !== 'undefined' && value.name !== 'content'
    case 'UnaryExpression':
      return false
    case 'AwaitExpression':
      return isValue(value.argument)
    case 'ConditionalExpression':
      return isValue(value.consequent) || isValue(value.alternate)
    case 'LogicalExpression':
      return (
        isValue(value.right) || (value.operator !== '&&' && isValue(value.left))
      )
    case 'CallExpression':
    case 'OptionalCallExpression': {
      const { callee } = value
      const name = isMember(callee) ? memberName(callee) : callee.name
      return !SIDE_EFFECT.test(name ?? '')
    }
    default:
      return true
  }
}

export function cssgenHooks({ j, root, context }: JsTransformApi) {
  /** Whether a function returns something Panda v1 would have used. */
  const returnsCss = (fn: any): boolean => {
    if (fn.body.type !== 'BlockStatement') return isValue(fn.body)
    return (
      j(fn.body)
        .find(j.ReturnStatement)
        .filter((p: ASTPath<any>) => {
          // A `return` in a callback is the callback's own
          for (let up = p.parent; up; up = up.parent) {
            if (isFunction(up.node)) return false
          }
          return isValue(p.node.argument)
        }).length > 0
    )
  }
  /** The function a name in this file stands for. */
  const named = (name: string): any =>
    root.find(j.FunctionDeclaration, { id: { name } }).nodes()[0] ??
    unwrap(
      root.find(j.VariableDeclarator, { id: { name } }).nodes()[0]?.init as any,
    )

  root.find(j.Node).forEach((path: ASTPath<any>) => {
    const node = path.node
    if (
      node.type !== 'ObjectProperty' &&
      node.type !== 'Property' &&
      node.type !== 'ObjectMethod'
    )
      return
    if (propertyKey(node) !== 'cssgen:done') return
    let fn = node.type === 'ObjectMethod' ? node : unwrap(node.value)
    if (fn.type === 'Identifier') fn = named(fn.name)
    if (!isFunction(fn) || !returnsCss(fn)) return
    context.flag(
      lineOf(node),
      'cssgen-done-return',
      'Panda v2 calls cssgen:done but ignores what it returns, so this CSS change is lost without an error. Make it in a PostCSS plugin that runs after Panda, or in a build step on the CSS file.',
      guide(CSSGEN_SECTION),
    )
  })
}
