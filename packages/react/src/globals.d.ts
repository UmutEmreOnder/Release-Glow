// Declare process.env.NODE_ENV for bundler replacement.
// This avoids pulling in @types/node for a browser-only library.
declare const process: { env: { NODE_ENV: string } };
