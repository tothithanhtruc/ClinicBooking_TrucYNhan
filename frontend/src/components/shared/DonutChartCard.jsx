export default function DonutChartCard({
  title,
  badgeText,
  centerValue,
  centerLabel,
  segments = [],
}) {
  const total = segments.reduce((sum, item) => sum + Number(item.value || 0), 0);
  const size = 156;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const computedSegments = segments.reduce(
    (acc, item) => {
      const value = Number(item.value || 0);
      const ratio = total > 0 ? value / total : 0;
      const dashLength = ratio * circumference;
      const gap = dashLength > 3 ? 2 : 0;
      const entry = {
        ...item,
        value,
        percent: total > 0 ? ((value / total) * 100).toFixed(1) : '0.0',
        dashArray: `${Math.max(dashLength - gap, 0)} ${circumference}`,
        dashOffset: -acc.offset,
      };
      return {
        offset: acc.offset + dashLength,
        list: [...acc.list, entry],
      };
    },
    { offset: 0, list: [] },
  ).list;

  return (
    <div className="admin-card p-3 p-md-4 h-100">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
        <h6 className="fw-bold mb-0 text-dark">{title}</h6>
        {badgeText && (
          <span className="badge bg-light text-secondary border fw-medium px-2 py-1">
            {badgeText}
          </span>
        )}
      </div>

      <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-3">
        <div className="position-relative flex-shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#eef2f7"
              strokeWidth={strokeWidth}
            />
            {total > 0 &&
              computedSegments.map((seg) => (
                <circle
                  key={seg.key || seg.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              ))}
          </svg>
          <div className="position-absolute top-50 start-50 translate-middle text-center">
            <div className="fw-bold fs-4 lh-1 text-dark">{centerValue ?? total}</div>
            <div className="text-muted mt-1" style={{ fontSize: 11 }}>
              {centerLabel}
            </div>
          </div>
        </div>

        <div className="flex-grow-1 w-100">
          {computedSegments.map((seg) => (
            <div
              key={seg.key || seg.label}
              className="d-flex align-items-center justify-content-between py-1"
              style={{ fontSize: 13 }}
            >
              <div className="d-flex align-items-center gap-2 min-w-0">
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: seg.color,
                    flexShrink: 0,
                  }}
                />
                <span className="text-secondary text-truncate">{seg.label}</span>
              </div>
              <div className="d-flex align-items-center gap-2 flex-shrink-0 ms-2">
                <span className="fw-semibold text-dark">{seg.value}</span>
                <span className="text-muted" style={{ fontSize: 11.5, minWidth: 44, textAlign: 'right' }}>
                  ({seg.percent}%)
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
