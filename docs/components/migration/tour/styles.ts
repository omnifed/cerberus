import { css } from '@/styled-system/css'

/** A row or card on the tour's stage. */
export const card = css({
  bgColor: 'page.surface.initial',
  border: '1px solid',
  borderColor: 'page.border.initial',
  rounded: 'xl',
})

/** Rows arrive in the order the codemod works in when a step opens. */
export const arrive = css({
  _motionSafe: {
    '& > *': {
      animationDuration: '320ms',
      animationFillMode: 'backwards',
      animationName: 'tourArrive',
      animationTimingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    },
    '& > :nth-child(2)': { animationDelay: '70ms' },
    '& > :nth-child(3)': { animationDelay: '140ms' },
    '& > :nth-child(4)': { animationDelay: '210ms' },
    '& > :nth-child(5)': { animationDelay: '320ms' },
  },
})
