import * as projectService from '../services/project.service.js'

export const createProject = async (req, res, next) => {
  try {
    const project = await projectService.createProject({
      ...req.body,
      ownerId: req.user.userId,
    })
    res.status(201).json({ success: true, data: project })
  } catch (err) {
    next(err)
  }
}

export const getMyProjects = async (req, res, next) => {
  try {
    const projects = await projectService.getMyProjects(req.user.userId)
    res.json({ success: true, data: projects })
  } catch (err) {
    next(err)
  }
}

export const getProject = async (req, res, next) => {
  try {
    const project = await projectService.getProjectById(req.params.projectId)
    res.json({ success: true, data: project })
  } catch (err) {
    next(err)
  }
}

export const updateProject = async (req, res, next) => {
  try {
    const project = await projectService.updateProject(req.params.projectId, req.body)
    res.json({ success: true, data: project })
  } catch (err) {
    next(err)
  }
}

export const deleteProject = async (req, res, next) => {
  try {
    await projectService.deleteProject(req.params.projectId)
    res.json({ success: true, message: 'Project deleted' })
  } catch (err) {
    next(err)
  }
}