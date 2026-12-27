import type { HttpContext } from '@adonisjs/core/http'
import { serializeComment } from '#app/comments/serializers/comment-serializer'
import {
  addComment,
  deleteComment,
  editComment,
  listComments,
} from '#app/comments/services/comments'
import {
  COMMENTS_SHOWN,
  commentInput,
  listCommentsInput,
} from '#app/comments/validators/comments-input'

export default class CommentsController {
  async index({ auth, params, request, response }: HttpContext) {
    const { last = COMMENTS_SHOWN } = await request.validateUsing(listCommentsInput)
    const user = auth.getUserOrFail()
    const { comments, total } = await listComments(user, params.id, params.number, last)
    return response.ok({ comments: comments.map((one) => serializeComment(one, user)), total })
  }

  async store({ auth, params, request, response }: HttpContext) {
    const { text } = await request.validateUsing(commentInput)
    const user = auth.getUserOrFail()
    const comment = await addComment(user, params.id, params.number, text)
    return response.created({ comment: serializeComment(comment, user) })
  }

  async update({ auth, params, request, response }: HttpContext) {
    const { text } = await request.validateUsing(commentInput)
    const user = auth.getUserOrFail()
    const { id, number, commentId } = params
    const comment = await editComment(user, id, number, commentId, text)
    return response.ok({ comment: serializeComment(comment, user) })
  }

  async destroy({ auth, params, response }: HttpContext) {
    const { id, number, commentId } = params
    await deleteComment(auth.getUserOrFail(), id, number, commentId)
    return response.noContent()
  }
}
