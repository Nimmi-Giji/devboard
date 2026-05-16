import * as memberService from '../services/member.service.js'

export const listMembers = async (req, res, next) => {
  try {
    const members = await memberService.listMembers(req.params.projectId)
    res.json({ success: true, data: members })
  } catch (err) {
    next(err)
  }
}

export const inviteMember = async (req, res, next) => {
  try {
    const member = await memberService.inviteMember({
      projectId: req.params.projectId,
      email:     req.body.email,
      role:      req.body.role,
      actorRole: req.membership.role,   // req.membership from loadMembership
    })
    res.status(201).json({ success: true, data: member })
  } catch (err) {
    next(err)
  }
}

export const updateMemberRole = async (req, res, next) => {
  try {
    const member = await memberService.updateMemberRole({
      projectId: req.params.projectId,
      memberId:  req.params.memberId,
      newRole:   req.body.role,
      actorRole: req.membership.role,
    })
    res.json({ success: true, data: member })
  } catch (err) {
    next(err)
  }
}

export const removeMember = async (req, res, next) => {
  try {
    await memberService.removeMember({
      projectId: req.params.projectId,
      memberId:  req.params.memberId,
      actorId:   req.user.userId,
      actorRole: req.membership.role,
    })
    res.json({ success: true, message: 'Member removed' })
  } catch (err) {
    next(err)
  }
}