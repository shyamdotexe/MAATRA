import React from 'react';
import { ClipboardList, FileText } from 'lucide-react';
import { Link } from 'react-router';

const statusLabels = {
  count: 'Count required', review: 'In review', flagged: 'Action required', signed: 'Verified',
  rejected: 'Rejected', needs_clarification: 'Clarification requested',
};

export default function SessionActivity({ activity, heading = 'Recent activity', activeRx, showClaim = false }) {
  return <section className="session-panel" aria-label={heading}>
    <div className="session-heading"><ClipboardList size={22} aria-hidden="true" />
      <div><h2>{heading}</h2><p>Prescriptions handled in this tab.</p></div>
    </div>
    {activity.length ? <ul className="session-list">
      {activity.map(({ rxId, status, at }) => <li key={rxId}>
        <span className="session-record-icon"><FileText size={21} aria-hidden="true" /></span>
        <div className="session-record"><strong>{rxId}</strong><time dateTime={at.toISOString()}>{at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time></div>
        <span className="session-status" data-status={status}>{statusLabels[status]}</span>
        {rxId === activeRx && <Link className="secondary-button" to={status === 'signed' ? '/pharmacist/completed' : '/pharmacist/review'}>Open</Link>}
      </li>)}
    </ul> : <div className="session-empty">
      <p>No prescriptions in this view yet.</p>
      {showClaim && <Link className="secondary-button" to="/pharmacist/claim">Scan & claim</Link>}
    </div>}
  </section>;
}
