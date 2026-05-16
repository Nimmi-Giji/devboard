const STATUS_STYLES = {
  BACKLOG:     'bg-gray-100 text-gray-600',
  TODO:        'bg-blue-100 text-blue-700',
  IN_PROGRESS: 'bg-yellow-100 text-yellow-700',
  IN_REVIEW:   'bg-purple-100 text-purple-700',
  DONE:        'bg-green-100 text-green-700',
}

const STATUS_LABELS = {
  BACKLOG:     'Backlog',
  TODO:        'To Do',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW:   'In Review',
  DONE:        'Done',
}

const PRIORITY_STYLES = {
  LOW:    'bg-gray-100 text-gray-600',
  MEDIUM: 'bg-blue-100 text-blue-700',
  HIGH:   'bg-orange-100 text-orange-700',
  URGENT: 'bg-red-100 text-red-700',
}

const LABEL_STYLES = {
  BUG:         'bg-red-50 text-red-600 border border-red-200',
  FEATURE:     'bg-purple-50 text-purple-600 border border-purple-200',
  TASK:        'bg-gray-50 text-gray-600 border border-gray-200',
  IMPROVEMENT: 'bg-green-50 text-green-600 border border-green-200',
}

export const StatusBadge = ({ status }) => (
  <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_STYLES[status]}`}>
    {STATUS_LABELS[status]}
  </span>
)

export const PriorityBadge = ({ priority }) => (
  <span className={`text-xs font-medium px-2 py-1 rounded-full ${PRIORITY_STYLES[priority]}`}>
    {priority[0] + priority.slice(1).toLowerCase()}
  </span>
)

export const LabelBadge = ({ label }) => (
  <span className={`text-xs font-medium px-2 py-1 rounded ${LABEL_STYLES[label] ?? 'bg-gray-100 text-gray-600'}`}>
    {label[0] + label.slice(1).toLowerCase()}
  </span>
)