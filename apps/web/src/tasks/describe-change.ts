import type { TaskEvent } from '@/lib/api'
import type { useAppI18n } from '@/lib/app-i18n'
import { PLATFORM_NAMES } from '@/platforms/platforms'

type Change = TaskEvent['change']
type Criteria = Extract<Change, { type: 'criteria' }>
type Messages = ReturnType<typeof useAppI18n>['messages']['tasks']

/** What someone did, in words that follow their name. A change to a list may say several things. */
export function describeChange(change: Change, messages: Messages): string[] {
  const { events: t, states, priorities } = messages
  switch (change.type) {
    case 'created':
      return [t.created]
    case 'title':
      return [t.title(change.before, change.after)]
    case 'description':
      return [t.description]
    case 'state':
      return [t.state(states[change.before], states[change.after])]
    case 'priority':
      return [t.priority(priorities[change.before], priorities[change.after])]
    case 'labels':
      return [
        ...(change.before.length > 0 ? [t.labelsRemoved(change.before)] : []),
        ...(change.after.length > 0 ? [t.labelsAdded(change.after)] : []),
      ]
    case 'criteria':
      return describeCriteria(change, t)
    case 'requires':
      return [
        ...change.before.map(({ title }) => t.waitsNoMore(title)),
        ...change.after.map(({ title }) => t.waits(title)),
      ]
    case 'links':
      return [
        ...change.before.map(({ url, label }) => t.linkRemoved(label ?? url)),
        ...change.after.map(({ url, label }) => t.linkAdded(label ?? url)),
      ]
    case 'issue': {
      const { before, after } = change
      return [
        ...(before ? [t.issueDeleted(`${PLATFORM_NAMES[before.platform]} #${before.number}`)] : []),
        ...(after ? [t.issueCreated(`${PLATFORM_NAMES[after.platform]} #${after.number}`)] : []),
      ]
    }
  }
}

function describeCriteria({ before, after }: Criteria, t: Messages['events']): string[] {
  const gone = [...before]
  const come = after.filter(({ text }) => {
    const index = gone.findIndex((one) => one.text === text)
    if (index !== -1) gone.splice(index, 1)
    return index === -1
  })
  const toggled = after.filter((one) => !come.includes(one))
  const [old, ...othersGone] = gone
  const [next, ...othersCome] = come
  return [
    ...toggled.map(({ text, checked }) =>
      checked ? t.criterionChecked(text) : t.criterionUnchecked(text),
    ),
    // One for one: it was reworded.
    ...(old && next && othersGone.length === 0 && othersCome.length === 0
      ? [t.criterionChanged(old.text, next.text)]
      : [
          ...gone.map(({ text }) => t.criterionRemoved(text)),
          ...come.map(({ text }) => t.criterionAdded(text)),
        ]),
  ]
}
