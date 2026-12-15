import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import PharmacistPortal from './PharmacistPortal.jsx';
import { mockApi, mockSigningPublicKey } from '../shared/apiMocks.js';

createRoot(document.getElementById('root')).render(<BrowserRouter>
  <PharmacistPortal {...mockApi} isDemo signingPublicKey={mockSigningPublicKey} />
</BrowserRouter>);
