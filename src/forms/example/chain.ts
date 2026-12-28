import type { Field, FormDefinition } from '../../engine/types'
import { example } from './definition'

// An invented form with a chain of questions: each one is shown only after "yes" to the one before.
const yesNo = [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }]

const works: Field = { kind: 'choice', id: 'works', label: 'Do you work?', options: yesNo }
const abroad: Field = { kind: 'choice', id: 'abroad', label: 'Do you work abroad?', options: yesNo, showWhen: { field: 'works', is: 'yes' } }
const country: Field = { kind: 'text', id: 'country', label: 'In which country?', required: true, showWhen: { field: 'abroad', is: 'yes' } }

function form(id: string, steps: FormDefinition['steps']): FormDefinition {
  return {
    ...example,
    id,
    steps,
    output: { fileName: 'chain - {country}' },
    delivery: { ...example.delivery, subject: 'chain - {country}', body: ['{country}'] },
  }
}

/** The three questions on three steps, in order. */
export const chain = form('chain', [
  { id: 'one', title: 'One', fields: [works] },
  { id: 'two', title: 'Two', fields: [abroad] },
  { id: 'three', title: 'Three', fields: [country] },
])

/** The same questions in the opposite order, so each one depends on a later one. */
export const reverseChain = form('reverse-chain', [
  { id: 'one', title: 'One', fields: [country] },
  { id: 'two', title: 'Two', fields: [abroad] },
  { id: 'three', title: 'Three', fields: [works] },
])

/** Two questions that wait for each other: a mistake in the form, which must not crash. */
export const loop: FormDefinition = form('loop', [
  {
    id: 'one', title: 'One', fields: [
      { kind: 'choice', id: 'a', label: 'A', options: yesNo, showWhen: { field: 'b', is: 'yes' } },
      { kind: 'choice', id: 'b', label: 'B', options: yesNo, showWhen: { field: 'a', is: 'yes' } },
    ],
  },
])
