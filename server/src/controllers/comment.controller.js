import * as commentService from '../services/comment.service.js'

export const addComment = async (req, res, next) => {
  try {
    //  issue's DB id,  req.issue in the route middleware 
    const comment = await commentService.addComment({
      issueId:  req.issue.id,
      authorId: req.user.userId,
      body:     req.body.body,
    })
    res.status(201).json({ success: true, data: comment })
  } catch (err) {
    next(err)
  }
}

export const editComment = async (req, res, next) => {
  try {
    const comment = await commentService.editComment({
      commentId: req.params.commentId,
      userId:    req.user.userId,
      body:      req.body.body,
    })
    res.json({ success: true, data: comment })
  } catch (err) {
    next(err)
  }
}

export const deleteComment = async (req, res, next) => {
  try {
    await commentService.deleteComment({
      commentId: req.params.commentId,
      userId:    req.user.userId,
      userRole:  req.membership.role,
    })
    res.json({ success: true, message: 'Comment deleted' })
  } catch (err) {
    next(err)
  }
}