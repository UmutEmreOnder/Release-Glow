import { ReleaseGlowProvider, GlowTarget, VERSION, type ReleaseGlowConfig } from '@releaseglow/react';

const config: ReleaseGlowConfig = {
  features: [
    {
      id: 'new-button',
      version: '1.0.0',
      title: 'New Feature',
      description: 'Check out this new button!',
    },
  ],
  activeFeatureIds: ['new-button'],
};

function App(): JSX.Element {
  return (
    <ReleaseGlowProvider config={config}>
      <div style={{ padding: '2rem' }}>
        <h1>ReleaseGlow Demo</h1>
        <p>Version: {VERSION}</p>

        <GlowTarget targetId="new-button">
          <button type="button">New Feature Button</button>
        </GlowTarget>
      </div>
    </ReleaseGlowProvider>
  );
}

export default App;
