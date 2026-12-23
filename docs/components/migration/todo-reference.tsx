import { DECIDES } from '@/data/migration/parts'
import rules from '@/data/migration/rules.json'
import { css } from '@/styled-system/css'
import { Grid, HStack } from '@/styled-system/jsx'
import { cerberus } from '@cerberus-design/react'
import { codeWords } from './code-words'
import { CopySearch } from './copy-search.client'
import { FinderItem } from './finder.client'
import { Inline, TextLink } from './inline'
import { TodoFinder } from './todo-finder.client'
import { WhoDot, WhoLabel } from './who'

const GUIDE = '/docs/get-started/migrating-to-v2'
/** How many show before a search. */
const FEW = 6

const TITLES: Record<string, string> = {
  dialog: 'Dialog',
  table: 'Table',
  tabs: 'Tabs',
  menu: 'Menu',
  clipboard: 'Clipboard',
  field: 'Field',
  pagination: 'Pagination',
  tooltip: 'Tooltip',
  carousel: 'Carousel',
  slider: 'Slider',
  'styled-system-type-changes': 'styled-system type changes',
  'the-panda-factory-is-styled-cerberus-comes-from-react':
    'The Panda factory is styled',
}

/** `5-component-namespaces` is step 5, "Component namespaces". */
function sectionTitle(id: string): string {
  if (TITLES[id]) return TITLES[id]
  const [, step, name] = /^(?:(\d)-)?(.*)$/.exec(id) ?? []
  const words = name.replaceAll('-', ' ')
  return step
    ? `Step ${step}: ${words}`
    : `${words[0].toUpperCase()}${words.slice(1)}`
}

/** Every kind of TODO, by its rule id. The data comes from the codemod. */
export function TodoReference() {
  return (
    <TodoFinder rules={rules}>
      {rules.map((rule, i) => {
        const decides = DECIDES[rule.agent as keyof typeof DECIDES]
        return (
          <FinderItem
            extra={i >= FEW}
            facts={{ transform: rule.transform, agent: rule.agent }}
            id={`rule-${rule.id}`}
            key={rule.id}
            name={rule.id}
            summary={
              <>
                <Grid
                  alignItems="baseline"
                  flex="1"
                  gap={{ base: '2px', md: 'md' }}
                  gridTemplateColumns={{
                    base: 'minmax(0, 1fr)',
                    md: '15.5rem minmax(0, 1fr)',
                  }}
                >
                  <code
                    className={css({
                      fontFamily: 'mono',
                      fontSize: '0.8125rem',
                      overflowWrap: 'anywhere',
                    })}
                  >
                    {rule.id}
                  </code>
                  <cerberus.span
                    color="page.text.200"
                    fontSize="sm"
                    lineHeight="1.45"
                  >
                    <Inline>{rule.summary}</Inline>
                  </cerberus.span>
                </Grid>
                <WhoDot who={decides.who} />
              </>
            }
          >
            <cerberus.p
              color="page.text.200"
              fontSize="0.8125rem"
              fontWeight="600"
              pb="xs"
            >
              What the TODO says
            </cerberus.p>
            <cerberus.p
              color="page.text.initial"
              fontSize="0.9375rem"
              lineHeight="1.65"
              maxW="68ch"
            >
              <Inline>{codeWords(rule.message)}</Inline>
            </cerberus.p>
            <HStack
              columnGap="lg"
              flexWrap="wrap"
              fontSize="sm"
              pt="sm"
              rowGap="xs"
            >
              <WhoLabel who={decides.who}>{decides.label}</WhoLabel>
              <TextLink href={`${GUIDE}#${rule.section}`}>
                {sectionTitle(rule.section)}
              </TextLink>
              <CopySearch command={`git grep -n "\\[${rule.id}\\]"`} />
            </HStack>
          </FinderItem>
        )
      })}
    </TodoFinder>
  )
}
