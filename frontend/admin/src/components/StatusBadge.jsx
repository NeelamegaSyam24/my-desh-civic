const STATUS_CONFIG = {
  submitted: { label: 'Submitted', bg: 'var(--color-status-submitted-bg)', text: 'var(--color-status-submitted-text)' },
  under_review: { label: 'Under review', bg: 'var(--color-status-review-bg)', text: 'var(--color-status-review-text)' },
  in_progress: { label: 'In progress', bg: 'var(--color-status-progress-bg)', text: 'var(--color-status-progress-text)' },
  resolved: { label: 'Resolved', bg: 'var(--color-status-resolved-bg)', text: 'var(--color-status-resolved-text)' },
  rejected: { label: 'Rejected', bg: 'var(--color-status-rejected-bg)', text: 'var(--color-status-rejected-text)' },
  escalated: { label: 'Escalated', bg: 'var(--color-status-overdue-bg)', text: 'var(--color-status-overdue-text)' },
  overdue: { label: 'Overdue', bg: 'var(--color-status-overdue-bg)', text: 'var(--color-status-overdue-text)' },
};

export default function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || { label: status, bg: '#eee', text: '#555' };

  return (
    <span
      style={{
        background: config.bg,
        color: config.text,
        fontSize: '10px',
        fontWeight: 600,
        padding: '3px 9px',
        borderRadius: '6px',
        whiteSpace: 'nowrap',
        display: 'inline-block',
      }}
    >
      {config.label}
    </span>
  );
}
