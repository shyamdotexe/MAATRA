import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.MAATRA_API_QA_URL ?? 'http://127.0.0.1:4332';
const reviewerKey = randomBytes(24).toString('hex');
const rxId = randomUUID();
const claimToken = randomBytes(24).toString('hex');
const patientToken = randomBytes(24).toString('hex');
const fixture = JSON.parse(await readFile(new URL('../src/shared/fixtures/signed-plan.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.MAATRA_QA_CHROME });

try {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
  context.setDefaultTimeout(10_000);
  let uploads = 0;
  let decisions = 0;
  let signed = false;

  await context.route('**/api/rx/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.endsWith('/upload')) {
      uploads++;
      assert.match(request.postData(), /name="consent"\r\n\r\ntrue/);
      await route.fulfill({ json: { rx_id: rxId, claim_token: claimToken, patient_token: patientToken, status: 'success' } });
      return;
    }
    assert.equal(url.pathname, `/api/rx/${rxId}/status`);
    assert.equal(url.searchParams.get('patient_token'), patientToken);
    await route.fulfill({ json: signed ? { status: 'signed', signed_plan: {
      raw_payload: fixture.raw_payload, signature: fixture.signature,
    } } : { status: 'pending_review', signed_plan: null } });
  });

  await context.route('**/api/pharmacist/**', async (route) => {
    const request = route.request();
    assert.equal(request.headers().authorization, `Bearer ${reviewerKey}`);
    const body = request.postDataJSON();
    if (new URL(request.url()).pathname.endsWith('/claim')) {
      assert.deepEqual(body, { rx_id: rxId, claim_token: claimToken });
      await route.fulfill({ json: { rx_id: rxId, upload_status: 'success', medicines: [{
        row_number: 1, crop_base64: null, brand: 'Dolo 650', catalog_id: 'drug_01',
        requires_blind_entry: true, triage_flags: [],
      }] } });
      return;
    }
    assert.deepEqual(body, { rx_id: rxId, claim_token: claimToken, action: 'needs_clarification' });
    decisions++;
    await route.fulfill({ json: { status: 'needs_clarification' } });
  });

  const pharmacist = await context.newPage();
  await pharmacist.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied', 'NotAllowedError'); };
  });
  await pharmacist.goto(`${origin}/pharmacist/login`);
  await pharmacist.getByLabel('Pharmacist access key').fill(reviewerKey);
  await pharmacist.getByRole('button', { name: 'Continue to claim' }).click();
  await pharmacist.getByRole('button', { name: 'Scan claim QR' }).click();
  await pharmacist.getByText(/Camera permission was denied/).waitFor();
  await pharmacist.getByLabel('Prescription ID').fill(rxId);
  await pharmacist.getByLabel('Claim token').fill(claimToken);
  await pharmacist.getByRole('button', { name: 'Continue', exact: true }).click();
  await pharmacist.getByLabel('Total medicines counted').fill('1');
  await pharmacist.getByRole('button', { name: 'Verify count' }).click();
  await pharmacist.getByText(/Prescription evidence unavailable/).waitFor();
  assert.ok(await pharmacist.getByRole('button', { name: 'Approve and sign' }).isDisabled());
  assert.equal(await pharmacist.getByLabel('Frequency').count(), 0);
  await pharmacist.getByRole('button', { name: 'Request clarification' }).click();
  await pharmacist.getByRole('heading', { name: 'Clarification requested' }).waitFor();
  assert.equal(decisions, 1);

  const deepLink = await context.newPage();
  await deepLink.goto(`${origin}/pharmacist?${new URLSearchParams({ rx_id: rxId, claim_token: claimToken })}`);
  await deepLink.getByText('Claim details loaded from the QR handoff.').waitFor();
  assert.equal(await deepLink.getByLabel('Prescription ID').inputValue(), rxId);
  assert.equal(await deepLink.getByLabel('Claim token').inputValue(), claimToken);
  await deepLink.waitForURL(`${origin}/pharmacist`);
  await deepLink.close();

  const patient = await context.newPage();
  await patient.goto(`${origin}/patient`);
  await patient.getByRole('button', { name: 'English', exact: true }).click();
  await patient.getByRole('button', { name: 'Use English' }).click();
  await patient.getByLabel('Prescription photo').setInputFiles({ name: 'corrupt.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a photo') });
  await patient.getByText(/photo could not be opened/).waitFor({ state: 'attached' });
  assert.ok(await patient.getByRole('button', { name: 'Agree and send photo' }).isDisabled());
  await patient.getByRole('button', { name: 'Retake prescription photo' }).click();
  assert.equal(uploads, 0);
  await patient.getByLabel('Prescription image from gallery').setInputFiles('../assets/sample_rx/rx_clean_pass.jpg');
  const polling = patient.waitForRequest((request) => request.url().includes('/status?'));
  await patient.getByRole('button', { name: 'Agree and send photo' }).click();
  await polling;
  await patient.getByRole('region', { name: 'Prescription photo received' }).waitFor();
  await patient.getByRole('button', { name: 'Continue to pharmacist QR' }).click();
  await patient.getByRole('img', { name: 'Claim QR for the pharmacist' }).waitFor();
  assert.equal(uploads, 1);
  await patient.close();

  signed = true;
  const returning = await context.newPage();
  await returning.goto(`${origin}/?rx=${rxId}`);
  await returning.getByRole('button', { name: 'Open dose history' }).waitFor();
  console.log('API browser stubs passed reviewer key, manual claim, evidence block, clarification, consent and signed patient return.');
} finally {
  await browser.close();
}
