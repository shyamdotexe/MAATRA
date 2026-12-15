import React, { useRef, useState } from 'react';
import { ArrowRight, ClipboardList, LockKeyhole, TriangleAlert } from 'lucide-react';

export default function MedicineCountPage({ rxId, expectedCount, onVerified }) {
  const [entry, setEntry] = useState('');
  const [error, setError] = useState('');
  const input = useRef(null);

  function submit(event) {
    event.preventDefault();
    const text = entry.trim();
    const count = Number(text);
    if (!/^\d+$/.test(text) || !Number.isSafeInteger(count) || count < 1) {
      setError('Enter a positive whole number.');
    } else if (count !== expectedCount) {
      setError('Count does not match. Recount every medicine line on the original prescription and try again.');
    } else {
      onVerified(count);
      return;
    }
    input.current.focus();
    input.current.select();
  }

  return (
    <section className="count-layout" aria-labelledby="count-title">
      <header className="workspace-heading">
        <span className="workspace-icon"><ClipboardList size={24} aria-hidden="true" /></span>
        <div><h1 id="count-title" tabIndex={-1}>Count medicines on prescription</h1><p className="prescription-id">{rxId}</p></div>
      </header>
      <div className="count-instructions"><LockKeyhole size={21} aria-hidden="true" />
        <div><h2>Independent count</h2><p>Use the original prescription and count every prescribed medicine line before entering the total here.</p></div>
      </div>
      <form className="count-panel" noValidate onSubmit={submit}>
        <label className="field-label" htmlFor="medicine-count">Total medicines counted</label>
        <input ref={input} id="medicine-count" type="text" inputMode="numeric" autoComplete="off" required
          value={entry} aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'count-error' : undefined}
          onChange={(event) => { setEntry(event.target.value); setError(''); }} />
        {error && (
          <p className="inline-error count-error" id="count-error" role="alert">
            <TriangleAlert size={18} aria-hidden="true" /> {error}
          </p>
        )}
        <button className="primary-button" type="submit">Verify count <ArrowRight size={17} aria-hidden="true" /></button>
      </form>
    </section>
  );
}
