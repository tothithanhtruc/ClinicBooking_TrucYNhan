export default function StatusBadge({ label, variant = 'secondary', dot = false }) {
  return (
    <span className={`admin-pill ${variant}`}>
      {dot && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            backgroundColor: 'currentColor',
            display: 'inline-block',
          }}
        />
      )}
      {label}
    </span>
  );
}
