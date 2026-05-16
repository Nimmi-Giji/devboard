// Client to Server
export const JOIN_PROJECT  = 'join:project'
export const LEAVE_PROJECT = 'leave:project'

// Server to Client
export const ISSUE_CREATED   = 'issue:created'
export const ISSUE_UPDATED   = 'issue:updated'
export const ISSUE_DELETED   = 'issue:deleted'
export const COMMENT_ADDED   = 'comment:added'
export const COMMENT_UPDATED = 'comment:updated'
export const COMMENT_DELETED = 'comment:deleted'
export const MEMBER_JOINED   = 'member:joined'
export const MEMBER_REMOVED  = 'member:removed'
export const MEMBER_ROLE_UPDATED = 'member:roleUpdated'
export const USER_ONLINE     = 'presence:online'
export const USER_OFFLINE    = 'presence:offline'