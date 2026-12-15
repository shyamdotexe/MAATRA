import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import PatientApp from './PatientApp.jsx';
import DemoClockControls from '../shared/DemoClockControls.jsx';
import { useMocks } from '../shared/api.js';
import '../app.css';
import './android.css';

if (useMocks) {
  const url = new URL(window.location.href);
  url.searchParams.set('demo', 'true');
  window.history.replaceState(null, '', url);
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    {useMocks && <p className="android-demo-label">Demo · sample data only</p>}
    <PatientApp sampleOnly={useMocks} />
    {useMocks && <DemoClockControls />}
  </BrowserRouter>,
);
