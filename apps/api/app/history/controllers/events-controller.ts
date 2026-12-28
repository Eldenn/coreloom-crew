import type { HttpContext } from '@adonisjs/core/http'
import { serializeEvent } from '#app/history/serializers/event-serializer'
import { listEvents } from '#app/history/services/list-events'
import { EVENTS_SHOWN, listEventsInput } from '#app/history/validators/events-input'

export default class EventsController {
  async index({ auth, params, request, response }: HttpContext) {
    const { last = EVENTS_SHOWN } = await request.validateUsing(listEventsInput)
    const user = auth.getUserOrFail()
    const { events, total } = await listEvents(user, params.id, params.number, last)
    return response.ok({ events: events.map(serializeEvent), total })
  }
}
