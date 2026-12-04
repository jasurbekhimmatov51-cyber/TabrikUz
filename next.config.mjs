// Return complete metadata in the initial HTML, including for Telegram crawlers.
export default {
  htmlLimitedBots: /.*/,
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'X-Frame-Options', value: 'DENY' }
    ] }];
  }
};
