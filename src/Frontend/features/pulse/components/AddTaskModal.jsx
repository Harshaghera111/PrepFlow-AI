import React, { useState, useEffect, useRef } from 'react';
import { detectTaskType } from '../utils/detectTaskType';
import { calculatePriority } from '../utils/priorityEngine';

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
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
        background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(3px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        padding: 16,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-task-title"
        className="card"
        style={{ width: '100%', maxWidth: '420px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
          <h2 id="add-task-title" style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: 'var(--text-1)' }}>Add New Task</h2>
          <button className="btn-icon" onClick={onClose} aria-label="Close dialog" title="Close">✕</button>
        </div>

        {error && (
          <div role="alert" style={{ color: 'var(--red)', fontSize: '12px', background: 'var(--red-muted)', padding: '8px 12px', borderRadius: '6px', marginBottom: '14px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label htmlFor="task-title" style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-2)', marginBottom: '5px' }}>Title</label>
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

          <div>
            <label htmlFor="task-deadline" style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-2)', marginBottom: '5px' }}>Deadline</label>
            <input
              id="task-deadline"
              type="datetime-local"
              className="auth-input"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="task-type" style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-2)', marginBottom: '5px' }}>
              Type {title.trim().length > 2 && !typeTouched ? '(auto-detected)' : ''}
            </label>
            <select
              id="task-type"
              className="auth-input"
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
              <span style={{ display: 'inline-block', marginTop: '6px', fontSize: '11px', color: 'var(--orange)', background: 'var(--orange-muted)', border: '1px solid var(--orange-border)', padding: '2px 8px', borderRadius: '100px' }}>
                Auto-detected: {effectiveType}
              </span>
            )}
          </div>

          <div>
            <label htmlFor="task-description" style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-2)', marginBottom: '5px' }}>Description (optional)</label>
            <textarea
              id="task-description"
              className="auth-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Details..."
              style={{ minHeight: '70px', resize: 'vertical' }}
              maxLength={500}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '4px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-orange">Add Task</button>
          </div>
        </form>
      </div>
    </div>
  );
}
