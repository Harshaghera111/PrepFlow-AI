import React from 'react';
import ReminderBadge from './ReminderBadge';
import { getEffectivePriority } from '../utils/priorityEngine';
import Icon from '../../../components/Icon';

/**
 * TaskCard UI component
 * @param {Object} props
 * @param {Object} props.task
 * @param {boolean} props.loading
 * @param {Function} props.onStatusToggle
 * @param {Function} props.onDelete
 */
export const TaskCardSkeleton = () => (
  <div className="skeleton" style={{ minHeight: 82, borderRadius: 14 }} />
);

const PRIORITY_COLORS = {
  low: 'var(--green)',
  medium: 'var(--yellow)',
  high: 'var(--orange)',
  critical: 'var(--red)',
};

const TYPE_STYLES = {
  assignment: 'badge-blue',
  study: 'badge-green',
  hackathon: 'badge-orange',
  event: 'badge-blue',
  holiday: '',
};

function capitalize(value) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : '';
}

export default function TaskCard({ task, loading, onStatusToggle, onDelete }) {
  if (loading) {
    return <TaskCardSkeleton />;
  }

  const priority = getEffectivePriority(task);
  const priorityColor = PRIORITY_COLORS[priority] || 'var(--text-3)';
  const typeClass = TYPE_STYLES[String(task.type || '').toLowerCase()] ?? '';
  const isCompleted = task.status === 'completed';
  const isMissed = task.status === 'missed';
  const deadline = task.deadline?.toDate ? task.deadline.toDate() : new Date(task.deadline);

  return (
    <article className={`task-card${isCompleted ? ' completed' : ''}${isMissed ? ' missed' : ''}`}>
      <div className="task-main">
        {/* Completion toggle */}
        <button
          type="button"
          className={`task-check${isCompleted ? ' done' : ''}`}
          onClick={onStatusToggle}
          aria-label={isCompleted ? `Mark "${task.title}" as pending` : `Mark "${task.title}" as completed`}
          title={isCompleted ? 'Mark as pending' : 'Mark as completed'}
          aria-pressed={isCompleted}
        >
          {isCompleted && <Icon name="check" size={12} strokeWidth={3} />}
        </button>

        <div className="task-body">
          <h3 className="task-title">{task.title}</h3>

          {task.description && <p className="task-desc">{task.description}</p>}

          <div className="task-meta">
            {task.type && <span className={`badge ${typeClass}`}>{capitalize(task.type)}</span>}
            <span className="badge" title={`Priority: ${priority}`}>
              <span className="priority-dot" style={{ background: priorityColor }} />
              {capitalize(priority)} priority
            </span>
            {task.deadline && !isCompleted && <ReminderBadge deadline={deadline} />}
            {isMissed && (
              <span className="badge badge-red">
                Missed{task.missedCount > 0 ? ` · ${task.missedCount}x` : ''}
              </span>
            )}
          </div>
        </div>

        <div className="task-side">
          <button
            type="button"
            className="btn-icon btn-icon-sm"
            onClick={onDelete}
            aria-label={`Delete task "${task.title}"`}
            title="Delete task"
          >
            <Icon name="trash" size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
