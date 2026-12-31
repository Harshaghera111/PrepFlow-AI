import React from 'react';
import { useNow } from '../utils/timeTick';
import Icon from '../../../components/Icon';

/**
 * Inline relative-time badge.
 * Red < 1hr or overdue, amber < 24hr, yellow < 72hr, neutral otherwise.
 * @param {Object} props
 * @param {Date} props.deadline
 */
export default function ReminderBadge({ deadline }) {
  const now = useNow();
  if (!deadline) return null;

  const d = deadline?.toDate ? deadline.toDate() : new Date(deadline);
  const ms = d.getTime() - now;
  const hrs = ms / 36e5;

  let tone = '';
  let text = `Due ${d.toLocaleDateString()}`;

  if (ms < 0) {
    tone = 'badge-red';
    text = 'Overdue';
  } else if (hrs < 1) {
    tone = 'badge-red';
    text = `Due in ${Math.max(1, Math.ceil(ms / 60000))} min`;
  } else if (hrs < 24) {
    tone = 'badge-orange';
    text = `Due in ${Math.ceil(hrs)} hrs`;
  } else if (hrs < 72) {
    tone = 'badge-yellow';
    text = `Due in ${Math.ceil(hrs / 24)} days`;
  }

  return (
    <span className={`badge ${tone}`.trim()} title={d.toLocaleString()}>
      <Icon name="clock" size={11} />
      {text}
    </span>
  );
}
