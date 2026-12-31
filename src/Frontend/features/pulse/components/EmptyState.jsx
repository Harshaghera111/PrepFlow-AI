import React from 'react';
import Icon from '../../../components/Icon';

export default function EmptyState({ title, subtitle, icon = 'listChecks' }) {
  return (
    <div className="empty-box">
      <span className="empty-box-icon">
        <Icon name={icon} size={19} />
      </span>
      <p className="empty-box-title">{title}</p>
      <p className="empty-box-text">{subtitle}</p>
    </div>
  );
}
