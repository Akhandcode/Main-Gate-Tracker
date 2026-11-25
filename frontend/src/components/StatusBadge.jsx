export function StatusBadge({ status }) {
  if (status === 'Inside') {
    return <span className="badge badge-inside">Inside</span>;
  }
  if (status === 'Exited') {
    return <span className="badge badge-exited">Exited</span>;
  }
  return <span className="badge badge-neutral">{status}</span>;
}
