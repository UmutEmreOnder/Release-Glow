import {
  ReleaseGlowProvider,
  GlowTarget,
  useGlowDismiss,
} from '@releaseglow/react';
import type { FeatureConfig } from '@releaseglow/react';

// ---------------------------------------------------------------------------
// Feature configuration — order determines priority (first eligible shows first)
// ---------------------------------------------------------------------------
const features: FeatureConfig[] = [
  {
    id: 'new-export',
    version: '1.0.0',
    targetId: 'export-btn',
    title: 'New Export Feature',
    description: 'Export your data in multiple formats including CSV and JSON.',
  },
  {
    id: 'dark-mode',
    version: '1.0.0',
    targetId: 'theme-toggle',
    title: 'Dark Mode',
    description: 'Toggle between light and dark themes for comfortable viewing.',
  },
];

// ---------------------------------------------------------------------------
// Global popover renderer — styled div with title, description, Got it! button
// ---------------------------------------------------------------------------
function defaultPopover({ title, description, dismiss }: { title: string; description?: string; dismiss: () => void }) {
  return (
    <div
      style={{
        background: '#1e1e2e',
        color: '#cdd6f4',
        borderRadius: '8px',
        padding: '16px 20px',
        maxWidth: '260px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
      }}
    >
      <h4 style={{ margin: '0 0 6px', color: '#cba6f7' }}>{title}</h4>
      {description && <p style={{ margin: '0 0 12px', fontSize: '14px', lineHeight: '1.4' }}>{description}</p>}
      <button
        onClick={dismiss}
        style={{
          background: '#cba6f7',
          color: '#1e1e2e',
          border: 'none',
          borderRadius: '4px',
          padding: '6px 14px',
          cursor: 'pointer',
          fontWeight: 600,
          fontSize: '13px',
        }}
      >
        Got it!
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DeepNestedDismiss — demonstrates useGlowDismiss from outside GlowTarget tree
// ---------------------------------------------------------------------------
function DeepNestedDismiss() {
  const dismissExport = useGlowDismiss('new-export');
  const dismissDarkMode = useGlowDismiss('dark-mode');

  return (
    <div
      style={{
        marginTop: '24px',
        padding: '12px 16px',
        border: '1px solid #45475a',
        borderRadius: '8px',
        background: '#313244',
      }}
    >
      <p style={{ margin: '0 0 8px', fontSize: '13px', color: '#a6adc8' }}>
        Programmatic dismiss (useGlowDismiss) — works from anywhere in the tree:
      </p>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          onClick={dismissExport}
          style={{ background: '#45475a', color: '#cdd6f4', border: 'none', borderRadius: '4px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}
        >
          Dismiss "new-export"
        </button>
        <button
          onClick={dismissDarkMode}
          style={{ background: '#45475a', color: '#cdd6f4', border: 'none', borderRadius: '4px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}
        >
          Dismiss "dark-mode"
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// App content — two GlowTargets with glow highlight styles
// ---------------------------------------------------------------------------
function AppContent() {
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', background: '#11111b', color: '#cdd6f4', minHeight: '100vh', padding: '40px 24px' }}>
      <h1 style={{ margin: '0 0 8px', color: '#cba6f7' }}>ReleaseGlow Demo</h1>
      <p style={{ margin: '0 0 32px', color: '#a6adc8', fontSize: '14px' }}>
        Phase 3 verification: eligibility, popover display, dismissal, and persistence.
      </p>

      {/* --- Export button target --- */}
      <div style={{ marginBottom: '24px' }}>
        <GlowTarget
          targetId="export-btn"
          placement="bottom"
          highlightStyle={{
            display: 'inline-block',
            borderRadius: '6px',
            boxShadow: '0 0 0 3px #cba6f7, 0 0 12px rgba(203,166,247,0.5)',
          }}
        >
          <button
            style={{
              background: '#45475a',
              color: '#cdd6f4',
              border: 'none',
              borderRadius: '6px',
              padding: '10px 20px',
              cursor: 'pointer',
              fontSize: '15px',
              fontWeight: 600,
            }}
          >
            Export Data
          </button>
        </GlowTarget>
      </div>

      {/* --- Theme toggle target --- */}
      <div style={{ marginBottom: '24px' }}>
        <GlowTarget
          targetId="theme-toggle"
          placement="bottom"
          highlightStyle={{
            display: 'inline-block',
            borderRadius: '6px',
            boxShadow: '0 0 0 3px #a6e3a1, 0 0 12px rgba(166,227,161,0.5)',
          }}
        >
          <button
            style={{
              background: '#45475a',
              color: '#cdd6f4',
              border: 'none',
              borderRadius: '6px',
              padding: '10px 20px',
              cursor: 'pointer',
              fontSize: '15px',
              fontWeight: 600,
            }}
          >
            Toggle Theme
          </button>
        </GlowTarget>
      </div>

      {/* --- Programmatic dismiss from outside GlowTarget --- */}
      <DeepNestedDismiss />

      {/* --- Verification instructions --- */}
      <div
        style={{
          marginTop: '40px',
          padding: '16px',
          border: '1px solid #45475a',
          borderRadius: '8px',
          background: '#181825',
          fontSize: '13px',
          color: '#a6adc8',
          lineHeight: '1.7',
        }}
      >
        <strong style={{ color: '#cdd6f4' }}>Verification checklist:</strong>
        <ol style={{ margin: '8px 0 0', paddingLeft: '20px' }}>
          <li>"Export Data" should glow (purple) with a popover below it on first load.</li>
          <li>Dismiss via: "Got it!" button, ESC key, or click outside the popover.</li>
          <li>After dismissal, "Toggle Theme" should glow (green) with its own popover.</li>
          <li>Dismiss again. No more popovers — both features are dismissed.</li>
          <li>Refresh the page. Neither feature reappears (localStorage persists).</li>
          <li>Clear localStorage and refresh — both features reappear in order.</li>
          <li>The "Dismiss" buttons below the targets use useGlowDismiss (programmatic path).</li>
        </ol>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Root — provider with global renderPopover
// ---------------------------------------------------------------------------
function App(): JSX.Element {
  return (
    <ReleaseGlowProvider
      features={features}
      renderPopover={defaultPopover}
      onStorageError={(error) => console.error('ReleaseGlow storage error:', error)}
    >
      <AppContent />
    </ReleaseGlowProvider>
  );
}

export default App;
