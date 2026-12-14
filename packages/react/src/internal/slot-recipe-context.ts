'use client'

import {
  createContext,
  createElement,
  useContext,
  type ElementType,
} from 'react'
import { createSlotRecipeContext as createPandaSlotRecipeContext } from 'styled-system/jsx'

/**
 * This module contains the slot recipe context that every compound
 * component's primitives are built with.
 * @module
 */

type SlotRecipeInput = Parameters<typeof createPandaSlotRecipeContext>[0]
type UnstyledProp = { unstyled?: boolean }

/**
 * Panda's `createSlotRecipeContext`, with `unstyled` that cascades: `unstyled`
 * on a provider part (usually `Root`) removes the recipe styles from that part
 * and from every part rendered inside it, portalled parts included. A part can
 * opt back in with `unstyled={false}`, and `unstyled` on a single part still
 * removes only that part's styles.
 *
 * Panda's version only removes the styles of the part that gets the prop.
 *
 * @example
 * ```tsx
 * const { withProvider, withContext } = createSlotRecipeContext(pinInput)
 * export const PinInputRoot = withProvider(ArkPinInput.Root, 'root')
 * export const PinInputInput = withContext(ArkPinInput.Input, 'input')
 * ```
 */
export function createSlotRecipeContext<R extends SlotRecipeInput>(
  recipe: R,
): ReturnType<typeof createPandaSlotRecipeContext<R>> {
  const panda = createPandaSlotRecipeContext(recipe)
  // One context per recipe, so an unstyled tree does not unstyle other
  // compound components rendered inside it
  const UnstyledContext = createContext(false)

  /** Resolves `unstyled` from the part's own prop, then from its tree */
  const useUnstyled = (props: UnstyledProp) => {
    const inherited = useContext(UnstyledContext)
    return props.unstyled ?? inherited
  }

  /** Wraps a provider part so the parts inside it inherit its `unstyled` */
  const provide = (Component: ElementType, name: string) => {
    function UnstyledProvider(props: UnstyledProp) {
      const unstyled = useUnstyled(props)
      return createElement(
        UnstyledContext.Provider,
        { value: unstyled },
        createElement(Component, { ...props, unstyled }),
      )
    }
    UnstyledProvider.displayName = name
    return UnstyledProvider
  }

  const withRootProvider = ((Component, options) =>
    provide(
      panda.withRootProvider(Component, options) as ElementType,
      'withUnstyledRootProvider',
    )) as typeof panda.withRootProvider

  const withProvider = ((Component, slot, options) =>
    provide(
      panda.withProvider(Component, slot, options) as ElementType,
      `withUnstyledProvider(${slot})`,
    )) as typeof panda.withProvider

  const withContext = ((Component, slot, options) => {
    const Consumer = panda.withContext(Component, slot, options) as ElementType
    function UnstyledConsumer(props: UnstyledProp) {
      const unstyled = useUnstyled(props)
      return createElement(Consumer, { ...props, unstyled })
    }
    UnstyledConsumer.displayName = `withUnstyledContext(${slot})`
    return UnstyledConsumer
  }) as typeof panda.withContext

  return { ...panda, withRootProvider, withProvider, withContext }
}
