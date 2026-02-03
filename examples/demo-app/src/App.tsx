import { useState } from 'react';
import {
  ReleaseGlowProvider,
  GlowTarget,
  useGlowTargets,
  useGlowExclusions,
} from '@releaseglow/react';
import { features } from './features';

// Debug component to show registered targets
function TargetDebug() {
  const targets = useGlowTargets();
  const { exclusions, markExcluded, isLoaded } = useGlowExclusions();

  const handleDismiss = async (featureId: string, version: string) => {
    await markExcluded(featureId, version);
    console.log(`Dismissed: ${featureId}@${version}`);
  };

  return (
    <div style={{ textAlign: 'left', margin: '2rem', padding: '1rem', border: '1px solid #444', borderRadius: '8px' }}>
      <h3>ReleaseGlow Debug</h3>
      <p><strong>Registered Targets:</strong> {targets.size}</p>
      <ul>
        {Array.from(targets.keys()).map(id => (
          <li key={id}>{id}</li>
        ))}
      </ul>
      <p><strong>Exclusions Loaded:</strong> {isLoaded ? 'Yes' : 'Loading...'}</p>
      <p><strong>Excluded Features:</strong> {exclusions.size}</p>
      <ul>
        {Array.from(exclusions).map(id => (
          <li key={id}>{id}</li>
        ))}
      </ul>
      <div style={{ marginTop: '1rem' }}>
        <button onClick={() => handleDismiss('new-counter', '1.0.0')}>
          Dismiss &quot;new-counter&quot;
        </button>
      </div>
    </div>
  );
}

function AppContent() {
  const [count, setCount] = useState(0);

  return (
    <>
      <div>
        <a href="https://vite.dev" target="_blank" rel="noreferrer">
          <GlowTarget targetId="vite-logo">
            <span style={{ fontSize: '2rem', fontWeight: 'bold', color: '#646cff' }}>Vite</span>
          </GlowTarget>
        </a>
      </div>
      <h1>ReleaseGlow Demo</h1>
      <div style={{ marginTop: '1rem' }}>
        <GlowTarget targetId="counter-button">
          <button type="button" onClick={() => setCount((count) => count + 1)}>
            count is {count}
          </button>
        </GlowTarget>
        <p>
          Edit <code>src/App.tsx</code> and save to test HMR
        </p>
      </div>
      <TargetDebug />
    </>
  );
}

function App(): JSX.Element {
  return (
    <ReleaseGlowProvider
      features={features}
      onStorageError={(error) => console.error('Storage error:', error)}
    >
      <AppContent />
    </ReleaseGlowProvider>
  );
}

export default App;
