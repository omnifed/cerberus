import type { Transform } from '@cerberus-design/codemod'

/** Several transforms as one, run in order, like the CLI does. */
export function chain(name: string, transforms: Transform[]): Transform {
  return {
    name,
    title: name,
    description: transforms.map((t) => t.name).join(', '),
    accepts: (file) => transforms.some((t) => t.accepts(file)),
    apply(source, context) {
      let current = source
      for (const transform of transforms) {
        if (!transform.accepts(context.file)) continue
        current = transform.apply(current, context) ?? current
      }
      return current === source ? undefined : current
    },
  }
}
