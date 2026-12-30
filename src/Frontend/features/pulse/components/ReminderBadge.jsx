import React from 'react';
import { useNow } from '../utils/timeTick';

/**
 * Inline relative-time badge.
 * Red < 24hr, amber < 72hr, neutral otherwise.
 * @param {Object} props
 * @param {Date} props.deadline
 */
export default function ReminderBadge({ deadline }) {
  const now = useNow();
  if (!deadline) return null;

  const d = deadline?.toDate ? deadline.toDate() : new Date(deadline);
  const ms = d.getTime() - now;
  const hrs = ms / 36e5;

  let bg = 'var(--bg-elevated)';
  let color = 'var(--text-3)';
  let border = 'var(--border)';
  let text = `Due ${d.toLocaleDateString()}`;

  if (ms < 0) {
    bg = 'var(--red-muted)';
    color = 'var(--red)';
    border = 'rgba(239,71,67,0.25)';
    text = 'Overdue';
  } else if (hrs < 1) {
    bg = 'var(--red-muted)';
    color = 'var(--red)';
    border = 'rgba(239,71,67,0.25)';
    text = `Due in ${Math.max(1, Math.ceil(ms / 60000))} min`;
  } else if (hrs < 24) {
    bg = 'var(--orange-muted)';
    color = 'var(--orange)';
    border = 'var(--orange-border)';
    text = `Due in ${Math.ceil(hrs)} hrs`;
  } else if (hrs < 72) {
    bg = 'var(--yellow-muted)';
    color = 'var(--yellow)';
    border = 'rgba(255,192,30,0.25)';
    text = `Due in ${Math.ceil(hrs / 24)} days`;
  }

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        fontSize: 11,
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: 999,
        background: bg,
        color,
        border: `1px solid ${border}`,
      }}
    >
      {text}
    </span>
  );
}
