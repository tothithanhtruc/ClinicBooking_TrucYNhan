export default function StatCard({
  icon,
  tone = 'blue',
  label,
  value,
  subText,
  subMuted = false,
}) {
  return (
    <div className="admin-stat-card">
      <div className={`admin-stat-icon tone-${tone}`}>{icon}</div>
      <div className="min-w-0">
        <div className="admin-stat-label text-truncate">{label}</div>
        <div className="admin-stat-value text-truncate">{value}</div>
        {subText && (
          <div className={`admin-stat-sub text-truncate ${subMuted ? 'muted' : ''}`}>
            {subText}
          </div>
        )}
      </div>
    </div>
  );
}
