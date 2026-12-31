import React from 'react';

// Small original decorative instrument marks for the existing 13 picker
// buttons. These are not app/launcher logos and do not carry data or actions.
const seals={
 transit:<><path d="M4 21V9l8-6 8 6v12M8 21V11h8v10M2 21h20M9 6h6M6 10l6-5 6 5"/></>,
 tactical:<><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6M12 12l6-5"/></>,
 street:<><path d="M12 2 21 8v8l-9 6-9-6V8zM4 8l8 5 8-5M12 13v8"/><path d="m7 6 5 3 5-3"/></>,
 mechanical:<><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3m0-14-3 3M8 16l-3 3"/></>,
 arcade:<><path d="M7 7 9 4h6l2 3 3 3v8h-4v-3H8v3H4v-8zM8 10h2m-1-1v2m5-1h2m1 3h2M6 19h12"/></>,
 crystal:<><path d="M12 2 20 10l-4 9-4 3-4-3-4-9zM12 2 9 10l3 12 3-12zM4 10h16"/></>,
 amber:<><path d="m12 3 10 18H2zM12 9v6m0 3v1"/></>,
 runeglass:<><path d="M12 21V4M12 14C4 14 3 9 3 6c5 0 9 2 9 8zm0 2c8 0 9-5 9-9-5 1-9 3-9 9z"/><path d="M8 22h8"/></>,
 infinity:<><path d="M12 12C8 3 2 6 2 12s6 9 10 0 10-9 10 0-6 9-10 0Z"/></>,
 eclipse:<><path d="M17 3a9.5 9.5 0 1 0 0 18 9.5 9.5 0 0 1 0-18Z"/><path d="M8 3a10 10 0 0 0 0 18" opacity=".4"/></>,
 scroll:<><path d="M6 4h12v16H6zM6 4C1 4 1 9 6 9m12 6c5 0 5 5 0 5M8 9h8m-8 3h8m-8 3h5"/></>,
 storm:<><path d="M20 8c-2-6-12-6-15 0-2 4 4 7 8 4 4-3 1-7-3-6M4 16c2 6 12 6 15 0 2-4-4-7-8-4-4 3-1 7 3 6"/></>,
 iris:<><path d="M2 12q10-14 20 0-10 14-20 0Z"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="2"/><path d="M12 7v2m0 6v2"/></>,
};
export function ThemeSeal({look}){
 const art=seals[look];if(!art)return null;
 return <svg className="look-world-seal" data-world-seal={look} viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">{art}</svg>;
}
