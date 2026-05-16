import * as issueService from '../services/issue.service.js'

export const createIssue = async (req, res, next) => {
  try {
    const issue = await issueService.createIssue({
      ...req.body,
      projectId:  req.params.projectId,
      reporterId: req.user.userId,
    })
    res.status(201).json({ success: true, data: issue })
  } catch (err) {
    next(err)
  }
}

export const listIssues = async (req, res, next) => {
  try {
    // Parse query params and provide defaults for pagination
    const filters = {
      status:     req.query.status,
      priority:   req.query.priority,
      label:      req.query.label,
      assigneeId: req.query.assigneeId,
      page:       req.query.page  ? parseInt(req.query.page,  10) : 1,
      limit:      req.query.limit ? parseInt(req.query.limit, 10) : 20,
    }

    const result = await issueService.listIssues(req.params.projectId, filters)
    res.json({ success: true, ...result })
  } catch (err) {
    next(err)
  }
}

export const getIssue = async (req, res, next) => {
  try {
    // :issueNumber in the URL is a string - parse it to int
    const issue = await issueService.getIssue(
      req.params.projectId,
      parseInt(req.params.issueNumber, 10)
    )
    res.json({ success: true, data: issue })
  } catch (err) {
    next(err)
  }
}

export const updateIssue = async (req, res, next) => {
  try {
    const issue = await issueService.updateIssue(
      req.params.projectId,
      parseInt(req.params.issueNumber, 10),
      req.body
    )
    res.json({ success: true, data: issue })
  } catch (err) {
    next(err)
  }
}

export const deleteIssue = async (req, res, next) => {
  try {
    await issueService.deleteIssue(
      req.params.projectId,
      parseInt(req.params.issueNumber, 10)
    )
    res.json({ success: true, message: 'Issue deleted' })
  } catch (err) {
    next(err)
  }
}