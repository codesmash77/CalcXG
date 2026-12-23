import React from 'react';

// Native vector glyphs share one stroke weight and optical grid; no new
// assets, fonts, runtime animation loops or external icon requests.
export function CommandIcon({ name }) {
  return <svg className="command-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {name === 'styles' && <><rect x="4" y="4" width="12" height="12" rx="2"/><path d="M8 19h10a1 1 0 0 0 1-1V8M4 9h12M9 4v12"/></>}
    {name === 'light' && <><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></>}
    {name === 'dark' && <path d="M20.4 15.5A9 9 0 0 1 8.5 3.6 9 9 0 1 0 20.4 15.5Z"/>}
    {name === 'help' && <><circle cx="12" cy="12" r="9"/><path d="M9.2 9a3 3 0 0 1 5.5 1.4c0 2.1-2.7 2.2-2.7 4M12 17.1h.01"/></>}
    {name === 'history' && <><path d="M5 5v5h5M5.2 9.8A8.5 8.5 0 1 1 4 15m7.5-7v5l3 2"/></>}
    {name === 'motion' && <><path d="M2 12h3l3-6 4 12 4-10 3 4h3"/><path d="M4 19h3m10-14h3"/></>}
    {name === 'updates' && <><path d="M20 8a8.5 8.5 0 0 0-14-3L3 8m0-5v5h5m-4 8a8.5 8.5 0 0 0 14 3l3-3m0 5v-5h-5"/><path d="M12 8v7m-3-3 3 3 3-3"/></>}
  </svg>;
}

export function CommandContent({ icon, caption, status = false }) {
  return <><CommandIcon name={icon}/><span className="command-caption">{caption}</span>{status && <span className="command-status" aria-hidden="true"/>}</>;
}
