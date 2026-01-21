import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { createInstance, Piral, createStandardApi } from 'piral';
import { layout, errors } from './layout';

// Pilet feed URL (pb locally on :9000, or your own feed service)
const feedUrl = (window as any).__PILET_FEED_URL__ || 'http://localhost:9000/api/v1/pilet';
// const feedUrl = "https://feed.piral.cloud/api/v1/pilet/ws-spike";

const instance = createInstance({
  state: {
    components: layout,
    errorComponents: errors,
  },
  plugins: [...createStandardApi()],
  requestPilets() {
    return fetch(feedUrl)
      .then((res) => res.json())
      .then((res) => res.items);
  },
});

const root = createRoot(document.querySelector('#app'));

root.render(<Piral instance={instance} />);
