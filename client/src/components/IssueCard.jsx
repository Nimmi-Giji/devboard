import { Link } from 'react-router-dom'
import { Draggable } from '@hello-pangea/dnd'

const PRIORITY_COLORS = {
  LOW:    'bg-gray-100 text-gray-600',
  MEDIUM: 'bg-blue-100 text-blue-700',
  HIGH:   'bg-orange-100 text-orange-700',
  URGENT: 'bg-red-100 text-red-700',
}

const LABEL_COLORS = {
  BUG:         'bg-red-50 text-red-600',
  FEATURE:     'bg-purple-50 text-purple-600',
  TASK:        'bg-gray-50 text-gray-600',
  IMPROVEMENT: 'bg-green-50 text-green-600',
}

// export const IssueCard = ({ issue, index }) => (
//   // Draggable wraps the card and gives it drag-and-drop superpowers
//   // draggableId must be a unique string; index tells dnd where it is in the list
//   <Draggable draggableId={issue.id} index={index}>
//     {(provided, snapshot) => (
//       <div
//         ref={provided.innerRef}
//         {...provided.draggableProps}
//         {...provided.dragHandleProps}
//         className={`bg-white border rounded-lg p-3 cursor-grab active:cursor-grabbing
//           transition-shadow select-none
//           ${snapshot.isDragging
//             ? 'shadow-lg border-blue-300 rotate-1'
//             : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'}`}
//       >
//         {/* Labels row */}
//         {issue.label && (
//           <span className={`inline-block text-xs px-1.5 py-0.5 rounded font-medium mb-1.5
//             ${LABEL_COLORS[issue.label] ?? 'bg-gray-100 text-gray-600'}`}>
//             {issue.label}
//           </span>
//         )}

//         {/* Title */}
//         <p className="text-sm font-medium text-gray-900 leading-snug mb-2">
//           {issue.title}
//         </p>

//         {/* Footer */}
//         <div className="flex items-center justify-between">
//           <span className="text-xs text-gray-400">#{issue.issueNumber}</span>
//           <div className="flex items-center gap-1.5">
//             <span className={`text-xs px-1.5 py-0.5 rounded font-medium
//               ${PRIORITY_COLORS[issue.priority] ?? ''}`}>
//               {issue.priority}
//             </span>
//             {issue.assignee && (
//               <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center
//                 text-white text-xs font-bold" title={issue.assignee.name}>
//                 {issue.assignee.name[0].toUpperCase()}
//               </div>
//             )}
//           </div>
//         </div>

//         {issue._count?.comments > 0 && (
//           <p className="text-xs text-gray-400 mt-1.5">
//              {issue._count.comments}
//           </p>
//         )}
//       </div>
//     )}
//   </Draggable>
// )
export const IssueCard = ({ issue, index, projectId }) => (
  <Draggable draggableId={issue.id} index={index}>
    {(provided, snapshot) => (
      <div
        ref={provided.innerRef}
        {...provided.draggableProps}
        {...provided.dragHandleProps}
        className={`bg-white border rounded-lg cursor-grab active:cursor-grabbing
          transition-shadow select-none
          ${snapshot.isDragging
            ? 'shadow-lg border-blue-300 rotate-1'
            : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'}`}
      >
        {/* Wrap content in Link — clicking navigates, dragging still works */}
        <Link
          to={`/projects/${projectId}/issues/${issue.issueNumber}`}
          className="block p-3"
          onClick={(e) => { if (snapshot.isDragging) e.preventDefault() }}
        >
          {issue.label && (
            <span className={`inline-block text-xs px-1.5 py-0.5 rounded font-medium mb-1.5
              ${LABEL_COLORS[issue.label] ?? 'bg-gray-100 text-gray-600'}`}>
              {issue.label}
            </span>
          )}
          <p className="text-sm font-medium text-gray-900 leading-snug mb-2">{issue.title}</p>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">#{issue.issueNumber}</span>
            <div className="flex items-center gap-1.5">
              <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${PRIORITY_COLORS[issue.priority] ?? ''}`}>
                {issue.priority}
              </span>
              {issue.assignee && (
                <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center
                  text-white text-xs font-bold" title={issue.assignee.name}>
                  {issue.assignee.name[0].toUpperCase()}
                </div>
              )}
            </div>
          </div>
          {issue._count?.comments > 0 && (
            <p className="text-xs text-gray-400 mt-1.5"> Comments {issue._count.comments}</p>
          )}
        </Link>
      </div>
    )}
  </Draggable>
)