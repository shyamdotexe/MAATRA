import React, { useEffect, useId, useRef, useState } from 'react';

export default function MedicineDatasetSearch({ writtenName, searchDataset }) {
  const id = useId();
  const request = useRef(null);
  const [name, setName] = useState(writtenName ?? '');
  const [results, setResults] = useState(null);
  const [status, setStatus] = useState('idle');

  useEffect(() => () => request.current?.abort(), []);

  async function search(event) {
    event.preventDefault();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setResults(null);
    setStatus('loading');
    try {
      const products = await searchDataset(name.trim(), { signal: controller.signal });
      if (controller.signal.aborted) return;
      setResults(products);
      setStatus('ready');
    } catch {
      if (!controller.signal.aborted) setStatus('error');
    }
  }

  function editName(event) {
    request.current?.abort();
    setName(event.target.value);
    setResults(null);
    setStatus('idle');
  }

  return (
    <details className="medicine-reference">
      <summary>Search the India medicines dataset</summary>
      <p className="field-feedback">Check brand, composition and pack details for an unlisted product.</p>
      <form onSubmit={search}>
        <label className="field-label" htmlFor={id}>Product name</label>
        <input id={id} value={name} onChange={editName} minLength={3} maxLength={100} required />
        <button className="secondary-button" type="submit" disabled={status === 'loading'}>Search products</button>
      </form>
      {status === 'loading' && <p role="status">Interpreting the name and searching products…</p>}
      {status === 'error' && <p role="status">Medicine search is unavailable. Check your connection and try again.</p>}
      {results && <div aria-live="polite">
        {results.length ? <>
          <p>Gemini suggested possible names. Verify each result against the prescription and pack, including its ingredients and strength.</p>
          <ul>
            {results.map((item, index) => <li key={index}>
              <strong>{item.name}</strong>
              <div>{item.match_reason} match</div>
              <div>{[item.manufacturer, ...item.composition, item.pack_size].filter(Boolean).join(' · ')}</div>
            </li>)}
          </ul>
        </> : <p>No matching products found. Check the prescription and try another spelling or ingredient.</p>}
      </div>}
    </details>
  );
}
