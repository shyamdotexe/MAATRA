import React, { useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { Link } from 'react-router';
import { searchCatalogue } from '../catalogue.js';
import MedicineDatasetSearch from '../components/MedicineDatasetSearch.jsx';

const pageSize = 20;

export default function CataloguePage({ searchDataset, canResume }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const results = searchCatalogue(query);

  return <section className="workspace-page" aria-labelledby="catalogue-title">
    <header className="workspace-heading">
      <span className="workspace-icon"><BookOpen size={24} aria-hidden="true" /></span>
      <div><h1 id="catalogue-title" tabIndex={-1}>Medicine catalogue</h1><p>Browse supported medicines by brand, generic name, strength or form.</p></div>
      {canResume && <Link className="secondary-button workspace-heading-action" to="/pharmacist/review">Resume review</Link>}
    </header>
    <div className="catalogue-panel">
      <label className="field-label" htmlFor="catalogue-search">Search supported medicines</label>
      <div className="drug-field"><Search size={18} aria-hidden="true" />
        <input id="catalogue-search" type="search" value={query} placeholder="Brand, generic, strength or form"
          onChange={(event) => { setQuery(event.target.value); setLimit(pageSize); }} />
      </div>
      <p className="field-feedback" role="status">{results.length ? `${results.length} supported results` : 'No supported medicines match this search.'}</p>
      {results.length > 0 && <ul className="catalogue-results" aria-label="Supported medicines">
        {results.slice(0, limit).map((drug) => <li key={drug.id}>
          <strong>{drug.brand_name}</strong><span>{drug.generic_name}</span><span>{drug.displayStrength}</span><span>{drug.form}</span>
        </li>)}
      </ul>}
      {results.length > limit && <button type="button" className="secondary-button" onClick={() => setLimit(limit + pageSize)}>Show more medicines</button>}
      {searchDataset && <MedicineDatasetSearch searchDataset={searchDataset} />}
    </div>
  </section>;
}
