import type { AnswerField, Condition, Conditions, Field, FormDefinition, Step, Values } from './types'

export function isFilled(value: string | string[] | undefined): boolean {
  if (Array.isArray(value)) return value.length > 0
  return typeof value === 'string' && value.trim().length > 0
}

function holdsOne(condition: Condition, values: Values): boolean {
  const value = values[condition.field]
  if ('filled' in condition) return isFilled(value)
  const wanted = Array.isArray(condition.is) ? condition.is : [condition.is]
  const held = Array.isArray(value) ? value : value === undefined ? [] : [value]
  return held.some(id => wanted.includes(id))
}

/** Every single condition inside, whichever way they are combined. */
export function conditionList(conditions: Conditions | undefined): Condition[] {
  if (conditions === undefined) return []
  if (Array.isArray(conditions)) return conditions
  return 'any' in conditions ? conditions.any : [conditions]
}

/** True when there is no condition, when every condition of a list holds, or when one of `any` holds. */
export function holds(conditions: Conditions | undefined, values: Values): boolean {
  if (conditions === undefined) return true
  if (!Array.isArray(conditions) && 'any' in conditions) return conditions.any.some(condition => holdsOne(condition, values))
  return conditionList(conditions).every(condition => holdsOne(condition, values))
}

export function isAnswerField(field: Field): field is AnswerField {
  return field.kind !== 'note'
}

/**
 * The answers that count: an answer counts only while its question is shown. A question whose
 * condition depends on the old answer of a hidden question is hidden too, however long the chain.
 * The stored answers are not changed, so they come back if the question is shown again.
 * Questions that wait for each other (a mistake in the form) count as shown, and nothing loops.
 */
export function countedValues(form: FormDefinition, values: Values): Values {
  const fields = new Map<string, Field>()
  for (const step of form.steps) for (const field of step.fields) fields.set(field.id, field)
  const shown = new Map<string, boolean>()
  const visiting = new Set<string>()

  const isShown = (id: string): boolean => {
    const field = fields.get(id)
    if (field === undefined || field.showWhen === undefined) return true
    const known = shown.get(id)
    if (known !== undefined) return known
    if (visiting.has(id)) return true
    visiting.add(id)
    const result = holds(field.showWhen, counting)
    visiting.delete(id)
    shown.set(id, result)
    return result
  }
  const counting: Values = new Proxy(values, {
    get(target, key) {
      if (typeof key !== 'string' || !isShown(key)) return undefined
      return target[key]
    },
  })

  const counted: Values = {}
  for (const [id, value] of Object.entries(values)) if (isShown(id)) counted[id] = value
  return counted
}

export function visibleFields(step: Step, form: FormDefinition, values: Values): Field[] {
  const counted = countedValues(form, values)
  return step.fields.filter(field => holds(field.showWhen, counted))
}

/** Every question that applies to these answers, in the form's order, with the step it is on. */
export function visibleAnswerFields(form: FormDefinition, values: Values): { step: Step; field: AnswerField }[] {
  return form.steps.flatMap(step =>
    visibleFields(step, form, values).filter(isAnswerField).map(field => ({ step, field })))
}

export function allAnswerFields(form: FormDefinition): AnswerField[] {
  return form.steps.flatMap(step => step.fields.filter(isAnswerField))
}

export function findField(form: FormDefinition, id: string): AnswerField | undefined {
  return allAnswerFields(form).find(field => field.id === id)
}
