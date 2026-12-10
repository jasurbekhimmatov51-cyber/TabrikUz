const headers = { "Content-Type": "text/plain; charset=utf-8" };

export function GET() {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";
  if (!/^ca-pub-\d{16}$/.test(client)) {
    return new Response("Ads publisher is not configured.\n", { status: 404, headers });
  }

  const publisher = client.slice(3);
  return new Response(`google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`, { headers });
}
