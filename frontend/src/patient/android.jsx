import React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import PatientApp from './PatientApp.jsx';
import DemoClockControls from '../shared/DemoClockControls.jsx';
import { useMocks } from '../shared/api.js';
import '../app.css';
import './android.css';

createRoot(document.getElementById('root')).render(
  <MemoryRouter initialEntries={[useMocks ? '/?demo=true' : '/']}>
    {useMocks && <p className="android-demo-label">Demo · sample data only</p>}
    <PatientApp sampleOnly={useMocks} />
    {useMocks && <DemoClockControls />}
  </MemoryRouter>,
);
