// Read-only visual evidence. A viewport observation is not proof of task attainment.
export async function inspectView(page) {
  const url = new URL(page.url());
  const isFlow = url.protocol === 'https:' &&
    ((url.hostname === 'labs.google' && /^\/fx\/(?:[^/]+\/)?tools\/flow(?:\/|$)/.test(url.pathname)) ||
     url.hostname === 'flow.google.com');
  if (!isFlow) throw new Error('FLOW_VIEW_UNAVAILABLE: not a Flow page');
  const before = page.url();
  const png = await page.screenshot({ type: 'png', fullPage: false });
  if (page.url() !== before) throw new Error('FLOW_VIEW_CHANGED: retry inspection');
  if (!Buffer.isBuffer(png) || png.length < 8 ||
      !png.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) {
    throw new Error('FLOW_VIEW_INVALID: no PNG evidence');
  }
  return { content: [
    { type: 'text', text: JSON.stringify({ status: 'observed', scope: 'browser_viewport', observed_at: new Date().toISOString(), attainment_verified: false }) },
    { type: 'image', mimeType: 'image/png', data: png.toString('base64') }
  ] };
}
