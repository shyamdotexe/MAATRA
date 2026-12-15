import React, { useState } from 'react';
import { Check, Volume2 } from 'lucide-react';

const options = [
  { code: 'en', name: 'English', confirm: 'Use English', symbol: 'A' },
  { code: 'ta', name: 'தமிழ்', confirm: 'தமிழைத் தேர்ந்தெடுக்கவும்', symbol: 'அ' },
  { code: 'hi', name: 'हिन्दी', confirm: 'हिन्दी चुनें', symbol: 'अ' },
];

export default function LanguagePicker({ current, onPreview, onChoose }) {
  const [selection, setSelection] = useState(current);
  const active = options.find((option) => option.code === selection);
  return (
    <section className="patient-stage patient-language-stage" aria-label="Choose a language">
      <div className="patient-languages" role="group" aria-label="Language audio previews">
        {options.map(({ code, name, symbol }) => (
          <button className="patient-button language-option" lang={code} key={code} type="button"
            aria-label={name} aria-pressed={code === selection} onClick={() => { setSelection(code); onPreview(code); }}>
            <span className="language-symbol" aria-hidden="true">{symbol}</span>
            <span className="language-name" aria-hidden="true">{name}</span>
            <Volume2 size={19} aria-hidden="true" />
            {code === selection && <Check className="language-selected" size={18} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <button className="patient-button patient-speaker" type="button" aria-label="Replay language preview"
        disabled={!active} onClick={() => onPreview(active.code)}><Volume2 size={32} aria-hidden="true" /></button>
      <button className="patient-button patient-primary language-confirm" type="button" lang={active?.code}
        disabled={!active} aria-label={active?.confirm ?? 'Confirm language'} onClick={() => onChoose(active.code)}>
        <Check size={40} aria-hidden="true" />
      </button>
    </section>
  );
}
