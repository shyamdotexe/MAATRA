const legacyKey = 'maatra-patient-handoff';
const prefix = 'maatra-patient-handoff:';

export function saveHandoff(storage, rxId, patientToken) {
  if (!rxId || !patientToken) return;
  const value = JSON.stringify({ rx_id: rxId, patient_token: patientToken });
  storage.setItem(prefix + rxId, value);
  storage.setItem(legacyKey, value);
}

export function findHandoff(storage, rxId) {
  function read(key) {
    try {
      const value = JSON.parse(storage.getItem(key));
      return value?.rx_id && typeof value.patient_token === 'string' && value.patient_token
        ? value : null;
    } catch { return null; }
  }
  if (rxId) {
    const stored = read(prefix + rxId);
    if (stored?.rx_id === rxId) return stored;
    const legacy = read(legacyKey);
    return legacy?.rx_id === rxId ? legacy : null;
  }
  return read(legacyKey);
}
