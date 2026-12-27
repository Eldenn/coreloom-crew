import { TaskCriterionSchema } from '#database/schema'

export default class TaskCriterion extends TaskCriterionSchema {
  static override table = 'task_criteria'
}
