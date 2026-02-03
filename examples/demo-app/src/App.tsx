import { ReleaseGlowProvider, GlowTarget, VERSION, type FeatureConfig } from '@releaseglow/react';

const features: FeatureConfig[] = [
  {
    id: 'new-button',
    version: '1.0.0',
    targetId: 'new-button',
    title: 'New Feature',
    description: 'Check out this new button!',
  },
];

function App(): JSX.Element {
  return (
    <ReleaseGlowProvider features={features}>
      <div style={{ padding: '2rem' }}>
        <h1>ReleaseGlow Demo</h1>
        <p>Version: {VERSION}</p>

        <GlowTarget targetId="new-button">
          <button type="button">New Feature Button Updated</button>
        </GlowTarget>
      </div>
    </ReleaseGlowProvider>
  );
}

export default App;
