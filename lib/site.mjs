export function siteUrl() {
  return 'https://tabrikuz-2027.vercel.app';
}

export const publicPaths = ['/', '/create', '/studio.html'];

export function pageMetadata(path, title, description, keywords) {
  const url = new URL(path, siteUrl()).href;
  const image = new URL('/api/og/default', siteUrl()).href;
  return {
    title, description, keywords,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title, description, url, type: 'website', locale: 'uz_UZ', siteName: 'TabrikUz',
      images: [{url: image, width: 1200, height: 630, alt: 'TabrikUz — Yangi yil muborak!'}]
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] }
  };
}
