import { describe, expect, it } from 'vitest'
import { example } from '../forms/example/definition'
import { countedValues, holds, visibleAnswerFields, visibleFields } from './conditions'
import { chain, loop, reverseChain } from '../forms/example/chain'

describe('conditions', () => {
  it('holds with no condition, on a chosen option, on one of several, and on a ticked box', () => {
    expect(holds(undefined, {})).toBe(true)
    expect(holds({ field: 'status', is: 'none' }, { status: 'none' })).toBe(true)
    expect(holds({ field: 'status', is: ['authorized', 'exempt'] }, { status: 'exempt' })).toBe(true)
    expect(holds({ field: 'status', is: 'none' }, {})).toBe(false)
    expect(holds({ field: 'topics', is: 'other' }, { topics: ['basics', 'other'] })).toBe(true)
    expect(holds({ field: 'name', filled: true }, { name: '  ' })).toBe(false)
    expect(holds({ field: 'name', filled: true }, { name: 'דנה' })).toBe(true)
  })

  it('needs every condition of a list', () => {
    const both = [{ field: 'status', is: 'none' }, { field: 'company', is: 'b' }]
    expect(holds(both, { status: 'none', company: 'b' })).toBe(true)
    expect(holds(both, { status: 'none', company: 'a' })).toBe(false)
  })

  it('is satisfied by any one condition of an `any` group', () => {
    const either = { any: [{ field: 'illness', is: 'yes' }, { field: 'medicine', is: 'yes' }] }
    expect(holds(either, { illness: 'no', medicine: 'yes' })).toBe(true)
    expect(holds(either, { illness: 'no', medicine: 'no' })).toBe(false)
    expect(holds(either, {})).toBe(false)
  })

  it('shows a note only while its condition holds', () => {
    const step = example.steps.find(candidate => candidate.id === 'preferences')!
    const notes = (session: string) => visibleFields(step, example, { session }).filter(field => field.kind === 'note').map(field => field.id)
    expect(notes('evening')).toEqual(['eveningNote'])
    expect(notes('morning')).toEqual([])
  })

  it('leaves a question that does not apply out of the answers', () => {
    const ids = (topics: string[]) => visibleAnswerFields(example, { topics }).map(({ field }) => field.id)
    expect(ids(['other'])).toContain('otherTopic')
    expect(ids(['basics'])).not.toContain('otherTopic')
  })
})

describe('a chain of questions', () => {
  const all = { works: 'no', abroad: 'yes', country: 'France' }
  const ids = (f: typeof chain, values: Record<string, string>) => visibleAnswerFields(f, values).map(({ field }) => field.id)

  it('hides a question whose question is hidden, even when the old answer would show it', () => {
    expect(ids(chain, { works: 'yes', abroad: 'yes', country: 'France' })).toEqual(['works', 'abroad', 'country'])
    expect(ids(chain, all)).toEqual(['works'])
  })

  it('works the same when each question depends on a later one', () => {
    expect(ids(reverseChain, { works: 'yes', abroad: 'yes' })).toEqual(['country', 'abroad', 'works'])
    expect(ids(reverseChain, all)).toEqual(['works'])
  })

  it('shows the old answers again when the first answer is changed back', () => {
    const values = { works: 'yes', abroad: 'yes', country: 'France' }
    expect(ids(chain, values)).toEqual(['works', 'abroad', 'country'])
    expect(values).toEqual({ works: 'yes', abroad: 'yes', country: 'France' })
  })

  it('does not crash when two questions wait for each other', () => {
    expect(() => visibleAnswerFields(loop, { a: 'yes', b: 'yes' })).not.toThrow()
    expect(() => countedValues(loop, { a: 'no', b: 'yes' })).not.toThrow()
  })
})
