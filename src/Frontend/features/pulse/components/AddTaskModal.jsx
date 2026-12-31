import React, { useState, useEffect, useRef } from 'react';
import { detectTaskType } from '../utils/detectTaskType';
import { calculatePriority } from '../utils/priorityEngine';
import Icon from '../../../components/Icon';

export default function AddTaskModal({ isOpen, onClose, onAdd }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [type, setType] = useState('study');
  const [typeTouched, setTypeTouched] = useState(false);
  const [error, setError] = useState(null);
  const titleRef = useRef(null);

  const effectiveType = typeTouched || title.trim().length <= 2 ? type : detectTaskType(title);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = setTimeout(() => titleRef.current?.focus(), 0);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (title.trim().length < 3 || title.trim().length > 120) {
      setError('Title must be between 3 and 120 characters.');
      return;
    }
    const d = new Date(deadline);
    if (!deadline || Number.isNaN(d.getTime()) || d.getTime() <= Date.now()) {
      setError('Deadline must be in the future.');
      return;
    }

    const reminderAt = d.getTime() - 60 * 60 * 1000 > Date.now()
      ? new Date(d.getTime() - 60 * 60 * 1000)
      : null;

    onAdd({
      title: title.trim(),
      description: description.trim(),
      type: effectiveType,
      deadline: d,
      status: 'pending',
      missedCount: 0,
      priority: calculatePriority(d, effectiveType, 0),
      autoDetected: !typeTouched,
      reminderAt,
    });

    // Reset form
    setTitle('');
    setDescription('');
    setDeadline('');
    setType('study');
    setTypeTouched(false);
    setError(null);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="add-task-title" className="card modal-card">
        <div className="modal-head">
          <div>
            <h2 id="add-task-title" className="modal-title">
              Add a task
            </h2>
            <p className="modal-subtitle">Assignments, study sessions, hackathons — keep them all in one place.</p>
          </div>
          <button type="button" className="btn-icon btn-icon-sm" onClick={onClose} aria-label="Close dialog" title="Close">
            <Icon name="x" size={16} />
          </button>
        </div>

        {error && (
          <div role="alert" className="alert alert-error" style={{ marginBottom: 14 }}>
            <Icon name="alert" size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label htmlFor="task-title" className="field-label">
              Task title
            </label>
            <input
              id="task-title"
              ref={titleRef}
              type="text"
              className="auth-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finish React assignment"
              maxLength={120}
            />
          </div>

          <div className="form-group">
            <label htmlFor="task-deadline" className="field-label">
              Deadline
            </label>
            <input
              id="task-deadline"
              type="datetime-local"
              className="auth-input"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="task-type" className="field-label">
              Type {title.trim().length > 2 && !typeTouched ? '(auto-detected)' : ''}
            </label>
            <select
              id="task-type"
              className="select-input"
              value={effectiveType}
              onChange={(e) => {
                setType(e.target.value);
                setTypeTouched(true);
              }}
            >
              <option value="study">Study</option>
              <option value="assignment">Assignment</option>
              <option value="hackathon">Hackathon</option>
              <option value="event">Event</option>
              <option value="holiday">Holiday</option>
            </select>
            {title.trim().length > 2 && !typeTouched && (
              <span className="autodetect-pill">
                <Icon name="sparkles" size={11} />
                Auto-detected: {effectiveType}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="task-description" className="field-label">
              Notes (optional)
            </label>
            <textarea
              id="task-description"
              className="auth-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add details, links or a quick reminder..."
              style={{ minHeight: 78 }}
              maxLength={500}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Icon name="plus" size={16} />
              Add task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
