import React, { useRef } from 'react';
import { BookOpen, Check, ClipboardCheck, ClipboardList, House, KeyRound, ListChecks,
  Menu, PackageCheck, ScanLine, ShieldAlert, X } from 'lucide-react';
import { NavLink } from 'react-router';
import BrandMark from '../../shared/BrandMark.jsx';

const navigation = [
  [ '', 'Dashboard', House ], ['claim', 'Scan & Claim', ScanLine],
  ['review', 'In Review', ClipboardList], ['completed', 'Completed', PackageCheck],
  ['catalogue', 'Medicine Catalogue', BookOpen], ['safety', 'Safety & Issues', ShieldAlert],
  ['login', 'Reviewer Access', KeyRound],
];

function SideNavigation({ onNavigate }) {
  return <>
    <div className="sidebar-brand"><BrandMark /><div><strong>MAATRA</strong><span>Pharmacist portal</span></div></div>
    <nav className="sidebar-navigation" aria-label="Pharmacist workspace">
      {navigation.map(([path, label, Icon]) => <NavLink key={path} end to={path ? `/pharmacist/${path}` : '/pharmacist'} onClick={onNavigate}>
        <Icon size={19} aria-hidden="true" /> {label}
      </NavLink>)}
    </nav>
    <div className="sidebar-botanical" aria-hidden="true" />
  </>;
}

export default function PharmacistShell({ stage, countVerified, section, isDemo, mainRef, children }) {
  const drawer = useRef(null);
  const steps = [
    ['Claim', ScanLine, stage !== 'claim'], ['Count', ListChecks, countVerified],
    ['Verify', ClipboardCheck, stage === 'signed'], ['Handoff', PackageCheck, false],
  ];
  const active = { claim: 0, count: 1, review: 2, decision: 2, signed: 3 }[stage];
  const showSteps = !['catalogue', 'login', 'safety'].includes(section);

  return <div className="pharmacist-portal">
    <aside className="portal-sidebar"><SideNavigation /></aside>
    <dialog ref={drawer} className="portal-drawer" aria-label="Pharmacist navigation">
      <form method="dialog" className="drawer-close"><button className="text-button" aria-label="Close navigation"><X size={22} /></button></form>
      <SideNavigation onNavigate={() => drawer.current.close()} />
    </dialog>
    <div className="portal-content">
      <header className="portal-header">
        <div className="portal-header-inner">
          <div className="portal-mobile-brand">
            <button className="text-button menu-toggle" type="button" aria-label="Open navigation" aria-haspopup="dialog"
              onClick={() => drawer.current.showModal()}><Menu size={22} aria-hidden="true" /></button>
            <BrandMark /><span>MAATRA</span>
          </div>
          {showSteps ? <nav className="portal-steps" aria-label="Prescription workflow">
            {steps.map(([label, Icon, done], index) => <span key={label} className="portal-step" aria-current={active === index ? 'step' : undefined}>
              {done ? <Check size={16} aria-label="Completed" /> : <Icon size={16} aria-hidden="true" />} {label}
            </span>)}
          </nav> : <span className="portal-context">Pharmacist workspace</span>}
          <span className="preview-label">{isDemo ? 'Demo mode' : 'Clinical workspace'}</span>
        </div>
      </header>
      <main className="portal-main" ref={mainRef}>{children}</main>
    </div>
  </div>;
}
