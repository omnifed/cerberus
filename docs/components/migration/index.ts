import { BehaviorDiagram } from './behavior-diagram'
import { NoteCallout, WarningCallout } from './callouts'
import { MigrationChecklist } from './checklist.client'
import { ComponentChange } from './component-change'
import { ComponentFinder } from './component-finder.client'
import { Details } from './details'
import { ErrorFix, ErrorList } from './error-list'
import { MigrationSteps } from './migration-steps'
import { StepDone } from './step-done.client'
import { TodoReference } from './todo-reference'
import { CodemodTour } from './tour'
import { WaysToFinish } from './ways-to-finish'
import { By } from './who'

/**
 * What the migration and codemod pages use in MDX. When you add one, write it
 * out for agents in `utils/migration-markdown.ts` too.
 */
export const migrationComponents = {
  BehaviorDiagram,
  By,
  CodemodTour,
  ComponentChange,
  ComponentFinder,
  Details,
  ErrorFix,
  ErrorList,
  MigrationChecklist,
  MigrationSteps,
  NoteCallout,
  StepDone,
  TodoReference,
  WarningCallout,
  WaysToFinish,
}
