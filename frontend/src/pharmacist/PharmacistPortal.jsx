import React, { useEffect, useRef, useState } from 'react';
import { ClipboardList, ScanLine, ShieldAlert } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import PharmacistShell from './components/PharmacistShell.jsx';
import SessionActivity from './components/SessionActivity.jsx';
import CataloguePage from './pages/CataloguePage.jsx';
import ClaimPage from './pages/ClaimPage.jsx';
import MedicineCountPage from './pages/MedicineCountPage.jsx';
import ReviewerAccessPage from './pages/ReviewerAccessPage.jsx';
import ReviewTriagePage from './pages/ReviewTriagePage.jsx';
import SignedReviewPage from './pages/SignedReviewPage.jsx';
import { claimDemo, demoCredentials } from './demoClaim.js';
import { verifyPlan } from '../shared/verifyPlan.js';
import { claimCredentials } from './claimCredentials.js';
import './portal.css';
import './workspace.css';

function claimLink(search) {
  const query = new URLSearchParams(search);
  return claimCredentials(query.get('rx_id'), query.get('claim_token'));
}

export default function PharmacistPortal({ claimPrescription = claimDemo, isDemo = claimPrescription === claimDemo,
  approvePrescription, getMedicineReference, searchMedicineDataset, downloadCard, downloadStickers, signingPublicKey }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [activity, setActivity] = useState([]);
  const [accessKey, setAccessKey] = useState('');
  const [handoff, setHandoff] = useState(() => claimLink(location.search));
  const { review, count, signed, decision } = session ?? {};
  const main = useRef(null);
  const path = location.pathname.split('/')[2];
  const section = ['claim', 'review', 'completed', 'catalogue', 'safety', 'login'].includes(path) ? path : 'dashboard';
  const flagged = review && requiresIssueReview(review);
  const step = review ? (signed ? 'signed' : decision ? 'decision' : count || flagged ? 'review' : 'count') : 'claim';
  const isWorking = step === 'count' || step === 'review';
  const claimSection = section === 'dashboard' || section === 'claim';

  useEffect(() => {
    const credentials = claimLink(location.search);
    if (!credentials) return;
    setHandoff(credentials);
    const query = new URLSearchParams(location.search);
    query.delete('rx_id');
    query.delete('claim_token');
    navigate({ pathname: location.pathname, search: query.toString() }, { replace: true });
  }, [location.pathname, location.search, navigate]);

  useEffect(() => {
    Array.from(main.current?.querySelectorAll('h1') ?? []).find((heading) => !heading.closest('[hidden]'))?.focus();
  }, [section, step]);

  function remember(rxId, status) {
    setActivity((previous) => [{ rxId, status, at: new Date() }, ...previous.filter((item) => item.rxId !== rxId)].slice(0, 12));
  }

  function startClaim() {
    if (isWorking && !window.confirm('Discard this local review draft and start a new claim?')) return;
    if (isWorking) setActivity((previous) => previous.filter((item) => item.rxId !== review.rx_id));
    setSession(null);
    navigate('/pharmacist/claim');
  }

  async function openReview(credentials, reviewerKey) {
    const data = await claimPrescription(credentials, { reviewerKey });
    if (data?.rx_id !== credentials.rx_id || !Array.isArray(data.medicines)
      || (!data.medicines.length && !data.review_flags?.length)) {
      throw new Error('Invalid prescription review');
    }
    const rowNumbers = new Set();
    for (const row of data.medicines) {
      if (!Number.isSafeInteger(row?.row_number) || row.row_number < 1 || rowNumbers.has(row.row_number)
        || (row.crop_base64 !== null && typeof row.crop_base64 !== 'string')
        || typeof row.requires_blind_entry !== 'boolean'
        || !Array.isArray(row.triage_flags) || row.triage_flags.some((flag) => typeof flag !== 'string')
        || new Set(row.triage_flags).size !== row.triage_flags.length
        || [row.brand, row.name, row.catalog_id].some((value) => value != null && typeof value !== 'string')) {
        throw new Error('Invalid prescription review row');
      }
      rowNumbers.add(row.row_number);
    }
    setSession({ review: data, credentials, reviewerKey });
    setHandoff(null);
    if (reviewerKey) setAccessKey(reviewerKey);
    remember(data.rx_id, requiresIssueReview(data) ? 'flagged' : 'count');
    navigate('/pharmacist/review');
  }

  async function signReview(medicines) {
    const result = await approvePrescription({ ...session.credentials, medicine_count: count, medicines }, { reviewerKey: session.reviewerKey });
    if (result?.status !== undefined && result.status !== 'approved') throw new Error('Approval was not confirmed');
    const plan = await verifyPlan(result, signingPublicKey);
    if (!Array.isArray(plan?.medicines) || !plan.medicines.length || plan.status === 'rejected' || plan.status === 'stopped') {
      throw new Error('Invalid approved plan');
    }
    const surplus = Array.isArray(result.surplus) ? result.surplus.filter((entry) =>
      Number.isSafeInteger(entry?.row_number) && entry.row_number > 0 &&
      Number.isSafeInteger(entry.required) && entry.required > 0 &&
      Number.isSafeInteger(entry.dispensed) && entry.dispensed > entry.required) : [];
    setSession((current) => current === session ? { ...current, signed: { medicines: plan.medicines, surplus } } : current);
    remember(review.rx_id, 'signed');
    navigate('/pharmacist/completed');
  }

  async function decideReview(action) {
    const result = await approvePrescription({ ...session.credentials, action }, { reviewerKey: session.reviewerKey });
    if (result?.status !== action) throw new Error('Decision was not confirmed');
    setSession((current) => current === session ? { ...current, decision: action } : current);
    remember(review.rx_id, action);
  }

  return <PharmacistShell stage={step} section={section} countVerified={Boolean(count)} isDemo={isDemo} mainRef={main}>
    {claimSection && <>
      {step === 'claim' ? <ClaimPage key={handoff?.rx_id} onClaim={openReview} initialCredentials={handoff} initialReviewerKey={accessKey}
        demoCredentials={isDemo ? demoCredentials : null}
        cleanDemoCredentials={isDemo && approvePrescription ? { rx_id: 'rx_upload_clean_001', claim_token: demoCredentials.claim_token } : null}
        requireAccessKey={!isDemo} /> : <section className="session-panel claim-resume">
          <h1 tabIndex={-1}>{section === 'dashboard' ? 'Pharmacist dashboard' : 'Scan & claim'}</h1>
          <p>{isWorking ? 'Resume the open prescription or start a new claim.' : 'Open the last decision or start a new claim.'}</p>
          <div className="print-actions">
            <Link className="secondary-button" to={signed ? '/pharmacist/completed' : '/pharmacist/review'}>Open current prescription</Link>
            <button type="button" className="primary-button" onClick={startClaim}><ScanLine size={17} aria-hidden="true" /> New prescription</button>
          </div>
        </section>}
      {section === 'dashboard' && <SessionActivity activity={activity} activeRx={review?.rx_id} />}
    </>}
    {step === 'count' && <div hidden={section !== 'review'}>
      <MedicineCountPage rxId={review.rx_id} expectedCount={review.medicines.length} onVerified={(verified) => {
        setSession({ ...session, count: verified });
        remember(review.rx_id, 'review');
      }} />
    </div>}
    {step === 'review' && <div hidden={section !== 'review'}>
      <ReviewTriagePage review={review} countVerified={Boolean(count)}
        onApprove={approvePrescription ? signReview : null} onDecision={approvePrescription ? decideReview : null}
        searchDataset={searchMedicineDataset && ((name, { signal }) =>
          searchMedicineDataset(name, { signal, reviewerKey: session.reviewerKey }))}
        loadReference={getMedicineReference && ((catalogId, { signal }) =>
          getMedicineReference(catalogId, { signal, reviewerKey: session.reviewerKey }))} />
    </div>}
    {section === 'review' && step === 'claim' && <section className="workspace-page">
      <header className="workspace-heading"><span className="workspace-icon"><ClipboardList aria-hidden="true" /></span>
        <div><h1 tabIndex={-1}>In review</h1><p>Start with the patient’s claim QR to open a prescription.</p></div>
      </header>
      <SessionActivity heading="Review queue" activity={activity.filter((item) => ['count', 'review', 'flagged'].includes(item.status))} showClaim />
    </section>}
    {section === 'review' && step === 'decision' && <section className="session-panel decision-panel">
      <h1 tabIndex={-1}>{decision === 'rejected' ? 'Prescription rejected' : 'Clarification requested'}</h1>
      <p>{decision === 'rejected' ? 'The patient will see that the prescription needs review.' : 'The prescription remains pending for the patient.'}</p>
      <button type="button" className="primary-button" onClick={startClaim}>New prescription</button>
    </section>}
    {section === 'review' && step === 'signed' && <section className="session-panel decision-panel">
      <h1 tabIndex={-1}>Review complete</h1><Link className="secondary-button" to="/pharmacist/completed">Open signed handoff</Link>
    </section>}
    {section === 'completed' && (signed ? <SignedReviewPage rxId={review.rx_id} medicines={signed.medicines} surplus={signed.surplus} isDemo={isDemo}
      onNewPrescription={startClaim}
      downloadCard={() => downloadCard(review.rx_id, { reviewerKey: session.reviewerKey })}
      downloadStickers={() => downloadStickers(review.rx_id, { reviewerKey: session.reviewerKey })} /> : <section className="workspace-page">
      <header className="workspace-heading"><div><h1 tabIndex={-1}>Completed</h1><p>Verified prescriptions from this tab.</p></div></header>
      <SessionActivity heading="Completed prescriptions" activity={activity.filter((item) => item.status === 'signed')} showClaim />
    </section>)}
    {section === 'safety' && <section className="workspace-page">
      <header className="workspace-heading"><span className="workspace-icon"><ShieldAlert aria-hidden="true" /></span>
        <div><h1 tabIndex={-1}>Safety &amp; issues</h1><p>Flagged prescriptions and decisions from this tab.</p></div></header>
      <SessionActivity heading="Prescriptions requiring attention" activeRx={review?.rx_id}
        activity={activity.filter((item) => ['flagged', 'rejected', 'needs_clarification'].includes(item.status))} />
    </section>}
    {section === 'catalogue' && <CataloguePage canResume={isWorking} searchDataset={searchMedicineDataset && accessKey
      ? (name, { signal }) => searchMedicineDataset(name, { signal, reviewerKey: accessKey }) : null} />}
    {section === 'login' && <ReviewerAccessPage isDemo={isDemo} hasKey={Boolean(accessKey)} onClear={() => setAccessKey('')}
      onUseKey={(key) => { setAccessKey(key); navigate('/pharmacist/claim'); }} />}
  </PharmacistShell>;
}

function requiresIssueReview(review) {
  return !review.medicines.length || ['flagged_conflict', 'flagged_out_of_scope', 'needs_manual_review'].includes(review.upload_status);
}
