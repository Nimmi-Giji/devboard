// import { Droppable } from '@hello-pangea/dnd'
// import { IssueCard } from './IssueCard.jsx'

// const COLUMN_STYLES = {
//   BACKLOG:     { header: 'bg-gray-100',   dot: 'bg-gray-400',   label: 'Backlog' },
//   TODO:        { header: 'bg-blue-50',    dot: 'bg-blue-400',   label: 'To Do' },
//   IN_PROGRESS: { header: 'bg-yellow-50',  dot: 'bg-yellow-400', label: 'In Progress' },
//   IN_REVIEW:   { header: 'bg-purple-50',  dot: 'bg-purple-400', label: 'In Review' },
//   DONE:        { header: 'bg-green-50',   dot: 'bg-green-400',  label: 'Done' },
// }

// export const Column = ({ status, issues }) => {
//   const style = COLUMN_STYLES[status]

//   return (
//     <div className="flex flex-col w-64 shrink-0">
//       {/* Column header */}
//       <div className={`${style.header} rounded-t-lg px-3 py-2 flex items-center gap-2`}>
//         <span className={`w-2 h-2 rounded-full ${style.dot}`} />
//         <span className="text-sm font-semibold text-gray-700">{style.label}</span>
//         <span className="ml-auto text-xs text-gray-500 bg-white rounded-full px-1.5 py-0.5">
//           {issues.length}
//         </span>
//       </div>

//       {/* Droppable is the drop target for this column */}
//       <Droppable droppableId={status}>
//         {(provided, snapshot) => (
//           <div
//             ref={provided.innerRef}
//             {...provided.droppableProps}
//             className={`flex-1 min-h-24 rounded-b-lg p-2 space-y-2 transition-colors
//               ${snapshot.isDraggingOver ? 'bg-blue-50 border-2 border-dashed border-blue-300' : 'bg-gray-50'}`}
//           >
//             {issues.map((issue, index) => (
//               <IssueCard key={issue.id} issue={issue} index={index} />
//             ))}
//             {provided.placeholder}
//           </div>
//         )}
//       </Droppable>
//     </div>
//   )
// }

import { useState } from 'react'
import { Droppable } from '@hello-pangea/dnd'
import { IssueCard } from './IssueCard.jsx'
import { CreateIssueModal } from './CreateIssueModal.jsx'

const COLUMN_STYLES = {
  BACKLOG:     { header: 'bg-gray-100',   dot: 'bg-gray-400',   label: 'Backlog' },
  TODO:        { header: 'bg-blue-50',    dot: 'bg-blue-400',   label: 'To Do' },
  IN_PROGRESS: { header: 'bg-yellow-50',  dot: 'bg-yellow-400', label: 'In Progress' },
  IN_REVIEW:   { header: 'bg-purple-50',  dot: 'bg-purple-400', label: 'In Review' },
  DONE:        { header: 'bg-green-50',   dot: 'bg-green-400',  label: 'Done' },
}

export const Column = ({ status, issues, projectId }) => {
  const style = COLUMN_STYLES[status]
  const [showModal, setShowModal] = useState(false)

  return (
    <div className="flex flex-col w-64 shrink-0">
      {/* Column header */}
      <div className={`${style.header} rounded-t-lg px-3 py-2 flex items-center gap-2`}>
        <span className={`w-2 h-2 rounded-full ${style.dot}`} />
        <span className="text-sm font-semibold text-gray-700">{style.label}</span>
        <span className="ml-auto text-xs text-gray-500 bg-white rounded-full px-1.5 py-0.5">
          {issues.length}
        </span>
        {/* + button - opens modal pre-filled with this column's status */}
        <button
          onClick={() => setShowModal(true)}
          className="ml-1 w-5 h-5 flex items-center justify-center rounded hover:bg-white/70 text-gray-500 hover:text-gray-800 transition-colors text-base leading-none"
          title={`Add issue to ${style.label}`}
        >
          +
        </button>
      </div>

      {/* Droppable */}
      <Droppable droppableId={status}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 min-h-24 rounded-b-lg p-2 space-y-2 transition-colors
              ${snapshot.isDraggingOver
                ? 'bg-blue-50 border-2 border-dashed border-blue-300'
                : 'bg-gray-50'}`}
          >
            {issues.map((issue, index) => (
              <IssueCard key={issue.id} issue={issue} index={index} projectId={projectId} />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      {/* Modal */}
      {showModal && (
        <CreateIssueModal
          projectId={projectId}
          defaultStatus={status}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  )
}