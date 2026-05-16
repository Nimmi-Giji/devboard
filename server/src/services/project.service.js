import prisma from '../config/db.js'
import { ApiError } from '../utils/ApiError.js'

export const createProject = async ({ name, description, ownerId }) => {
  // Use a transaction: create project AND add creator as OWNER atomically.
  // If either step fails, both are rolled back to ensure there are no orphaned projects.
  const project = await prisma.$transaction(async (tx) => {
    const newProject = await tx.project.create({
      data: { name, description, ownerId },
    })

    await tx.projectMember.create({
      data: {
        projectId: newProject.id,
        userId: ownerId,
        role: 'OWNER',
      },
    })

    return newProject
  })

  return project
}

export const getMyProjects = async (userId) => {
  // Return all projects where the user is a member (any role)
  const memberships = await prisma.projectMember.findMany({
    where: { userId },
    include: {
      project: {
        include: {
          _count: { select: { members: true, issues: true } },
        },
      },
    },
    orderBy: { joinedAt: 'desc' },
  })

  return memberships.map((m) => ({
    ...m.project,
    myRole: m.role,
  }))
}

export const getProjectById = async (projectId) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, avatarUrl: true } },
        },
        orderBy: { joinedAt: 'asc' },
      },
      _count: { select: { issues: true } },
    },
  })

  if (!project) throw new ApiError(404, 'Project not found')
  return project
}

export const updateProject = async (projectId, { name, description }) => {
  const project = await prisma.project.update({
    where: { id: projectId },
    data: { name, description },
  })
  return project
}

export const deleteProject = async (projectId) => {
  // Cascade deletes handle members, issues, comments, attachments
  await prisma.project.delete({ where: { id: projectId } })
}