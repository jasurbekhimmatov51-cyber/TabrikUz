import {siteUrl, publicPaths} from '../lib/site.mjs';

export default function sitemap() {
  return publicPaths.map(path => ({url: new URL(path, siteUrl()).href}));
}
