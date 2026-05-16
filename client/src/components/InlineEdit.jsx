import { useState, useRef, useEffect } from 'react'

// onSave(newValue) is called when the user commits the edit.
export const InlineEdit = ({ value, onSave, multiline = false, className = '', placeholder = 'Click to edit…' }) => {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft]     = useState(value ?? '')
  const ref = useRef(null)

  // Focus input when editing starts
  useEffect(() => {
    if (editing) ref.current?.focus()
  }, [editing])

  const commit = () => {
    setEditing(false)
    if (draft.trim() !== (value ?? '').trim()) {
      onSave(draft.trim())
    }
  }

  const cancel = () => {
    setDraft(value ?? '')
    setEditing(false)
  }

  const handleKey = (e) => {
    if (e.key === 'Escape') cancel()
    // For single-line: Enter commits. For multiline: Shift+Enter = newline, Enter commits
    if (e.key === 'Enter' && (!multiline || !e.shiftKey)) {
      e.preventDefault()
      commit()
    }
  }

  if (!editing) {
    return (
      <div
        onClick={() => setEditing(true)}
        className={`cursor-text rounded px-1 -mx-1 hover:bg-gray-100 transition-colors ${className}
          ${!value ? 'text-gray-400 italic' : ''}`}
        title="Click to edit"
      >
        {value || placeholder}
      </div>
    )
  }

  const sharedClass = `w-full border border-blue-400 rounded-lg px-3 py-2 text-sm
    focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white`

  return (
    <div>
      {multiline ? (
        <textarea
          ref={ref} rows={4} value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKey} onBlur={commit}
          className={`${sharedClass} resize-none`}
        />
      ) : (
        <input
          ref={ref} value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKey} onBlur={commit}
          className={sharedClass}
        />
      )}
      <p className="text-xs text-gray-400 mt-1">
        {multiline ? 'Shift+Enter for newline · ' : ''}Enter to save · Esc to cancel
      </p>
    </div>
  )
}