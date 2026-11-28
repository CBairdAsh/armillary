import { C, FONTS, navBtn, panelStyle } from '../tokens.js';
import { APP_VERSION, KOFI_URL, LINKTREE, RELEASE_NOTES, SUBSTACK_URL } from '../config.js';

const SEEN_KEY = 'armillary_seen_release';

export function releaseAlreadySeen() {
  try {
    return localStorage.getItem(SEEN_KEY) === APP_VERSION;
  } catch {
    return true;
  }
}

export function markReleaseSeen() {
  try {
    localStorage.setItem(SEEN_KEY, APP_VERSION);
  } catch {
    // A failed write means the header mark may return next visit.
  }
}

export default function UpdateNotice({ onBack }) {
  return (
    <div style={{ ...panelStyle(), maxWidth: 660, margin: '0 auto', fontFamily: FONTS.MONO }}>
      <div style={{ fontSize: 11, letterSpacing: 3, color: C.TEXT_FAINT, marginBottom: 6 }}>
        WHAT'S NEW
      </div>
      <div style={{ fontSize: 18, letterSpacing: 3, color: C.PRIMARY, marginBottom: 12 }}>
        v{APP_VERSION}
      </div>
      <p style={{ margin: '0 0 14px', color: C.TEXT, fontSize: 13, lineHeight: 1.6 }}>
        Generate Sol is the system you already know. Add Names fills the blanks. A rare shell can close over a star.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
        {RELEASE_NOTES.map(note => (
          <div key={note.label}>
            <div style={{ fontSize: 12, letterSpacing: 2, color: C.HABITABLE }}>{note.label.toUpperCase()}</div>
            <div style={{ fontSize: 13, color: C.TEXT_DIM, lineHeight: 1.55, marginTop: 2 }}>{note.detail}</div>
          </div>
        ))}
      </div>
      <div style={{ borderTop: `1px solid ${C.BORDER}`, marginTop: 4, paddingTop: 12 }}>
        <p style={{ margin: '0 0 12px', color: C.TEXT, fontSize: 13, lineHeight: 1.6 }}>
          Armillary is free and no account is required. Your current system saves automatically in your browser. If it's useful to you, a coffee is always appreciated.
        </p>
        <a href={KOFI_URL} target="_blank" rel="noopener noreferrer" style={{ ...navBtn(false, '#FF6B6B'), textDecoration: 'none', display: 'inline-block', fontSize: 13 }}>
          ☕ Buy me a coffee on Ko-fi
        </a>
        <p style={{ color: C.TEXT_DIM, fontSize: 13, margin: '14px 0 8px' }}>
          Built by Kummer Wolfe — fiction author and worldbuilder.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
          <a href={LINKTREE} target="_blank" rel="noopener noreferrer" style={{ ...navBtn(false, C.PRIMARY), textDecoration: 'none', display: 'inline-block', fontSize: 13 }}>
            ✦ My Linktr.ee
          </a>
          <a href={SUBSTACK_URL} target="_blank" rel="noopener noreferrer" style={{ ...navBtn(false, C.PRIMARY), textDecoration: 'none', display: 'inline-block', fontSize: 13 }}>
            ✦ Read my fiction on Substack
          </a>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
        <button type="button" onClick={onBack} style={navBtn(true, C.PRIMARY)}>Back to system</button>
      </div>
    </div>
  );
}
