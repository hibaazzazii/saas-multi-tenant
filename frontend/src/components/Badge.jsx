export default function Badge({ kind, value, label }) {
  return <span className={`badge ${kind}-${value}`}>{label}</span>;
}
