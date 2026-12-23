'use client'

import type { ReactNode } from 'react'
import { useCerberusContext } from '../../context/cerberus'
import { extractParts } from '../../internal/extract-parts'
import { Show } from '../show/index'
import {
  StepsDescription,
  StepsIndicator,
  StepsItem,
  StepsItemContext,
  StepsSeparator,
  StepsTitle,
  StepsTrigger,
  type StepsItemProps,
} from './primitives'

const PARTS = {
  trigger: StepsTrigger,
  indicator: StepsIndicator,
  title: StepsTitle,
  description: StepsDescription,
  separator: StepsSeparator,
}

export type StepsItemGroupProps = StepsItemProps & {
  /**
   * A short line of text under the step's title.
   */
  description?: ReactNode
  /**
   * What screen readers hear after the title of a finished step.
   * @default 'completed'
   */
  completedLabel?: string
}

/**
 * The ItemGroup component is an abstraction of the primitives that renders one
 * step in `Steps.List`. Its children are the step's title. The marker shows the
 * step's number, then a check when the step is done.
 *
 * Direct `Steps.Trigger`, `Steps.Indicator`, `Steps.Title`,
 * `Steps.Description` or `Steps.Separator` children override that part. A part
 * child with children replaces its default content.
 * @description [Cerberus Docs](https://cerberus.digitalu.design/docs/components/steps)
 * @description [Ark Docs](https://ark-ui.com/docs/components/steps)
 * @example
 * ```tsx
 * <Steps.List>
 *   <Steps.ItemGroup index={0} description="Your name and email">
 *     Account
 *   </Steps.ItemGroup>
 *   <Steps.ItemGroup index={1}>Billing</Steps.ItemGroup>
 * </Steps.List>
 * ```
 */
export function StepsItemGroup(props: StepsItemGroupProps) {
  const {
    children,
    completedLabel = 'completed',
    description,
    ...itemProps
  } = props
  const { icons } = useCerberusContext()
  const { selectChecked: CheckIcon } = icons
  const { parts, content } = extractParts(children, PARTS)

  const { children: triggerChildren, ...triggerProps } = parts.trigger ?? {}
  const { children: indicatorChildren, ...indicatorProps } =
    parts.indicator ?? {}
  const { children: titleChildren, ...titleProps } = parts.title ?? {}
  const { children: descriptionChildren, ...descriptionProps } =
    parts.description ?? {}
  const descriptionContent = descriptionChildren ?? description

  return (
    <StepsItem {...itemProps}>
      <StepsItemContext>
        {(item) => (
          <>
            <StepsTrigger {...triggerProps}>
              {triggerChildren ?? (
                <>
                  <StepsIndicator {...indicatorProps}>
                    {indicatorChildren ??
                      (item.completed ? <CheckIcon /> : item.index + 1)}
                  </StepsIndicator>
                  <StepsTitle {...titleProps}>
                    {titleChildren ?? content}
                    <Show when={item.completed}>
                      <span data-part="completed-label">
                        {' '}
                        ({completedLabel})
                      </span>
                    </Show>
                    <Show when={descriptionContent}>
                      <StepsDescription {...descriptionProps}>
                        {descriptionContent}
                      </StepsDescription>
                    </Show>
                  </StepsTitle>
                </>
              )}
            </StepsTrigger>
            <Show when={!item.last}>
              <StepsSeparator {...parts.separator} />
            </Show>
          </>
        )}
      </StepsItemContext>
    </StepsItem>
  )
}
