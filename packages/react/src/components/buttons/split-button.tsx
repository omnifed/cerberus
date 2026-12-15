'use client'

import { useMemo } from 'react'
import { useCerberusContext } from '../../context/cerberus'
import { splitProps } from '../../utils'
import { Menu } from '../menu/index'
import { ButtonEl, type ButtonProps } from './button'
import { ButtonIcon } from './icon'
import { IconButton, type IconButtonProps } from './icon-button'
import { ButtonGroup } from './primitives'

/**
 * This module provides an abstraction for a SplitButton component.
 * @module SplitButton
 */

export interface SplitButtonProps extends Omit<ButtonProps, 'size'> {
  /**
   * The text for the primary action button.
   */
  actionText: string
  /**
   * The size of the SplitButton.
   */
  size?: IconButtonProps['size']
}

/**
 * A SplitButton component that combines a primary action button with a
 * dropdown menu for additional actions.
 * The action button is a `<Button>`, so `pending` disables it and swaps its
 * `Button.Icon` for a Spinner. `unstyled` removes the recipe styles from the
 * group, the action button and the menu trigger. The menu renders after
 * the group, not in a portal, so it stays inside a Dialog's content.
 * @definition [Cerberus docs](https://cerberus.digitalu.design/docs/components/split-button)
 */
export function ButtonSplitButton(props: SplitButtonProps) {
  const [elProps, { usage = 'filled', actionText }, actionProps] = splitProps(
    props,
    ['children'],
    ['usage', 'actionText'],
  )

  const { icons } = useCerberusContext()
  const { selectArrow: SelectArrow } = icons

  const iconShape = useMemo(() => {
    return actionProps.shape === 'rounded' ? 'circle' : 'square'
  }, [actionProps.shape])

  // The group recipe only has `sharp`, `rounded` and `default` (the other
  // button shapes)
  const groupShape =
    actionProps.shape === 'rounded' || actionProps.shape === 'sharp'
      ? actionProps.shape
      : 'default'

  return (
    <Menu>
      <ButtonGroup
        layout="attached"
        shape={groupShape}
        unstyled={actionProps.unstyled}
      >
        <ButtonEl {...actionProps} size={props.size} usage={usage}>
          <ButtonIcon />
          {actionText}
        </ButtonEl>

        <Menu.Trigger asChild>
          <IconButton
            ariaLabel="More options"
            palette={actionProps.palette}
            disabled={actionProps.pending}
            shape={iconShape}
            size={props.size}
            unstyled={actionProps.unstyled}
            usage={usage}
          >
            <SelectArrow />
          </IconButton>
        </Menu.Trigger>
      </ButtonGroup>

      {/* The group is a stacking context (`isolation: isolate`), so the menu
          renders after it to layer above positioned siblings. It is not
          portalled, so inside a Dialog it stays in the dialog's content. */}
      <Menu.ContentGroup>{elProps.children}</Menu.ContentGroup>
    </Menu>
  )
}

/**
 * A primary action button with a dropdown menu of other actions; an alias of
 * `Button.SplitButton`.
 * @see {@link ButtonSplitButton}
 */
export const SplitButton = ButtonSplitButton
