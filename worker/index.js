// Runs only for the home page and /audio/* (see run_worker_first in
// wrangler.jsonc). It does two things:
//
// 1. Sends http:// and www. visitors to https://alarmel.stream.
// 2. Answers Range requests for audio. Cloudflare's static asset server ignores
//    them, but browsers need them to seek within a recording, and Safari needs
//    them to play audio at all.
const HOST = 'alarmel.stream';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isOurs = url.hostname === HOST || url.hostname === `www.${HOST}`;
    if (isOurs && (url.hostname !== HOST || url.protocol !== 'https:')) {
      url.hostname = HOST;
      url.protocol = 'https:';
      return Response.redirect(url.href, 301);
    }

    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 200) return asset;

    const headers = new Headers(asset.headers);
    headers.set('Accept-Ranges', 'bytes');
    const full = () => new Response(asset.body, { status: 200, headers });

    const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') ?? '');
    if (request.method !== 'GET' || !match || (!match[1] && !match[2])) return full();

    // If the file changed since the browser cached part of it, send it whole.
    const ifRange = request.headers.get('If-Range');
    if (ifRange && ifRange !== headers.get('ETag')) return full();

    // Recordings are a few MB at most, so holding one in memory is fine.
    const bytes = await asset.arrayBuffer();
    const size = bytes.byteLength;
    const start = match[1] ? Number(match[1]) : Math.max(size - Number(match[2]), 0);
    const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;

    if (start > end) {
      headers.delete('Content-Length');
      headers.set('Content-Range', `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }

    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    headers.set('Content-Length', String(end - start + 1));
    return new Response(bytes.slice(start, end + 1), { status: 206, headers });
  },
};
