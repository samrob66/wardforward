import { Hono } from 'hono';
import type { Env } from './types';
import { renderLanding } from './views/landing';
import { renderPrivacy } from './views/privacy';
import { installErrorPages } from './views/errorPages';

// wardforward.com — static marketing / entry point.
export const landing = new Hono<{ Bindings: Env }>();
installErrorPages(landing);

landing.get('/', (c) => c.html(renderLanding()));

// Public and indexable (Google's OAuth consent screen links here). Also on the app host.
landing.get('/privacy', (c) => c.html(renderPrivacy()));

landing.get('/robots.txt', (c) =>
  c.text('User-agent: *\nAllow: /\n', 200, { 'content-type': 'text/plain; charset=utf-8' }),
);

landing.get('/favicon.ico', (c) => c.body(null, 204));

export default landing;
