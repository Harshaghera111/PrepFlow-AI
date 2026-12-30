import React from 'react';
import ReminderBadge from './ReminderBadge';
import { getEffectivePriority } from '../utils/priorityEngine';

/**
 * TaskCard UI component
 * @param {Object} props
 * @param {Object} props.task
 * @param {boolean} props.loading
 * @param {Function} props.onStatusToggle
 * @param {Function} props.onDelete
 */
export const TaskCardSkeleton = () => (
  <div className="card skeleton" style={{ minHeight: '80px' }} />
);

const PRIORITY_COLORS = {
  low: 'var(--green)',
  medium: 'var(--yellow)',
  high: 'var(--orange)',
  critical: 'var(--red)',
};

const TYPE_STYLES = {
  assignment: { bg: 'var(--blue-muted)', color: 'var(--blue)', border: 'var(--blue-border)' },
  study: { bg: 'var(--green-muted)', color: 'var(--green)', border: 'var(--green-border)' },
  hackathon: { bg: 'var(--orange-muted)', color: 'var(--orange)', border: 'var(--orange-border)' },
  event: { bg: 'var(--blue-muted)', color: 'var(--blue)', border: 'var(--blue-border)' },
  holiday: { bg: 'var(--bg-elevated)', color: 'var(--text-3)', border: 'var(--border)' },
};

export default function TaskCard({ task, loading, onStatusToggle, onDelete }) {
  if (loading) {
    return <TaskCardSkeleton />;
  }

  const priority = getEffectivePriority(task);
  const priorityColor = PRIORITY_COLORS[priority] || 'var(--text-3)';
  const typeStyle = TYPE_STYLES[String(task.type || '').toLowerCase()] || TYPE_STYLES.holiday;

  const isCompleted = task.status === 'completed';
  const isMissed = task.status === 'missed';

  const deadline = task.deadline?.toDate ? task.deadline.toDate() : new Date(task.deadline);

  return (
    <div className={`card ${isMissed ? 'card-accent-red' : ''}`} style={{ opacity: isCompleted ? 0.6 : 1 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1 }}>
          {/* Completion toggle */}
          <button
            onClick={onStatusToggle}
            aria-label={isCompleted ? `Mark "${task.title}" as pending` : `Mark "${task.title}" as completed`}
            title={isCompleted ? 'Mark as pending' : 'Mark as completed'}
            style={{
              width: '18px', height: '18px', borderRadius: '50%', marginTop: '2px',
              border: `2px solid ${isCompleted ? 'var(--green)' : 'var(--border-strong)'}`,
              background: isCompleted ? 'var(--green)' : 'transparent',
              cursor: 'pointer', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: 0,
            }}
          >
            {isCompleted && <span style={{ color: '#fff', fontSize: '10px', lineHeight: 1 }}>✓</span>}
          </button>

          <div style={{ flex: 1, minWidth: 0 }}>
            <h4 style={{
              fontSize: '14px', fontWeight: 600, color: 'var(--text-1)', margin: 0,
              textDecoration: isCompleted ? 'line-through' : 'none',
              wordBreak: 'break-word',
            }}>
              {task.title}
            </h4>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
              <span style={{
                fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999,
                background: typeStyle.bg, color: typeStyle.color, border: `1px solid ${typeStyle.border}`,
              }}>
                {task.type}
              </span>
              {task.deadline && !isCompleted && <ReminderBadge deadline={deadline} />}
              {isMissed && (
                <span style={{ fontSize: '11px', color: 'var(--red)', fontWeight: 600 }}>
                  Missed{task.missedCount > 0 ? ` (${task.missedCount})` : ''}
                </span>
              )}
            </div>

            {task.description && (
              <p style={{ fontSize: '13px', color: 'var(--text-2)', marginTop: '6px', marginBottom: 0 }}>
                {task.description}
              </p>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <div
            style={{ width: 8, height: 8, borderRadius: '50%', background: priorityColor }}
            title={`Priority: ${priority}`}
          />
          <button
            className="btn-icon"
            onClick={onDelete}
            aria-label={`Delete task "${task.title}"`}
            title="Delete"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
