import React, { useState } from 'react';
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import BrandMark from '../../shared/BrandMark.jsx';

export default function ReviewerAccessPage({ isDemo, hasKey, onUseKey, onClear }) {
  const [key, setKey] = useState('');

  return <section className="access-layout" aria-labelledby="access-title">
    <div className="access-brand"><BrandMark /><span>MAATRA</span><ShieldCheck size={24} aria-hidden="true" /></div>
    <div className="access-content">
      <KeyRound className="workspace-icon" size={25} aria-hidden="true" />
      <h1 id="access-title" tabIndex={-1}>Reviewer access</h1>
      {isDemo ? <>
        <p>Practise the claim and review workflow with synthetic prescriptions.</p>
        <Link className="primary-button" to="/pharmacist/claim">Open demo workspace <ArrowRight size={17} aria-hidden="true" /></Link>
      </> : <>
        <p>Enter your pharmacist access key. The server checks it when you claim a prescription.</p>
        <form onSubmit={(event) => { event.preventDefault(); if (key.trim()) onUseKey(key.trim()); }}>
          <label className="field-label" htmlFor="entry-reviewer-key">Pharmacist access key</label>
          <input id="entry-reviewer-key" type="password" autoComplete="new-password" spellCheck={false}
            value={key} onChange={(event) => setKey(event.target.value)} required />
          <button type="submit" className="primary-button" disabled={!key.trim()}>Continue to claim <ArrowRight size={17} aria-hidden="true" /></button>
          {hasKey && <button type="button" className="text-button" onClick={onClear}>Clear key for new claims</button>}
        </form>
      </>}
    </div>
  </section>;
}
