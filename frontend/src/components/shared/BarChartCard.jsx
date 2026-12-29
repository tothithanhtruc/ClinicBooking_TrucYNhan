export default function BarChartCard({ title, badgeText, bars = [] }) {
  const maxValue = Math.max(...bars.map((b) => Number(b.value || 0)), 1);
  const roundedCeiling = Math.ceil(maxValue / 5) * 5 || 5;
  const ticks = [
    roundedCeiling,
    Math.round(roundedCeiling * 0.75),
    Math.round(roundedCeiling * 0.5),
    Math.round(roundedCeiling * 0.25),
    0,
  ];

  return (
    <div className="admin-card p-3 p-md-4 h-100 d-flex flex-column">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
        <h6 className="fw-bold mb-0 text-dark">{title}</h6>
        {badgeText && (
          <span className="badge bg-light text-secondary border fw-medium px-2 py-1">
            {badgeText}
          </span>
        )}
      </div>

      <div className="d-flex flex-grow-1 align-items-stretch gap-2 pt-2" style={{ minHeight: 175 }}>
        <div
          className="d-flex flex-column justify-content-between text-muted text-end pe-1"
          style={{ fontSize: 11, minWidth: 28, paddingBottom: 26 }}
        >
          {ticks.map((tick, idx) => (
            <span key={`${tick}-${idx}`}>{tick}</span>
          ))}
        </div>

        <div className="flex-grow-1 d-flex flex-column justify-content-end position-relative">
          <div
            className="d-flex align-items-end justify-content-around gap-2 flex-grow-1 border-bottom pb-1"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to bottom, transparent, transparent 24%, #f1f5f9 25%)',
            }}
          >
            {bars.map((bar) => {
              const value = Number(bar.value || 0);
              const heightPercent = Math.max(
                value > 0 ? Math.round((value / roundedCeiling) * 100) : 4,
                4,
              );
              return (
                <div
                  key={bar.key || bar.label}
                  className="d-flex flex-column align-items-center justify-content-end h-100"
                  style={{ flex: 1, maxWidth: 66 }}
                >
                  <span className="fw-semibold text-dark mb-1" style={{ fontSize: 12 }}>
                    {value}
                  </span>
                  <div
                    title={`${bar.label}: ${value}`}
                    style={{
                      width: 28,
                      height: `${heightPercent}%`,
                      minHeight: 6,
                      backgroundColor: bar.color,
                      borderRadius: '6px 6px 2px 2px',
                      transition: 'height 0.3s ease',
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div className="d-flex justify-content-around gap-1 pt-2">
            {bars.map((bar) => (
              <div
                key={`lbl-${bar.key || bar.label}`}
                className="text-muted text-center text-truncate"
                style={{ flex: 1, fontSize: 11.5 }}
                title={bar.label}
              >
                {bar.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
