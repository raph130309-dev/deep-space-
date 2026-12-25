const test = require('node:test');
const assert = require('node:assert/strict');
const { parseTessFits } = require('../fits-parser.js');
const { searchBLS } = require('../signal-bls.js');

// Public example used in the official STScI tutorial for reading a TESS light curve.
const FITS_URL = 'https://mast.stsci.edu/api/v0.1/Download/file?uri=mast:TESS/product/tess2018206045859-s0001-0000000025155310-0120-s_lc.fits';

test('parses a real public TESS SPOC light-curve FITS file from MAST', async () => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);
  try {
    const response = await fetch(FITS_URL, { signal: controller.signal, redirect: 'follow' });
    assert.equal(response.ok, true, `MAST download failed: HTTP ${response.status}`);
    const contentType = response.headers.get('content-type') || '';
    const buffer = await response.arrayBuffer();
    assert.ok(buffer.byteLength > 100_000, `Unexpectedly small FITS response (${buffer.byteLength} bytes; ${contentType})`);
    const result = parseTessFits(buffer);
    assert.ok(result.total > 100, 'Expected a real light curve with many cadences');
    assert.ok(result.points.length > 100, 'Expected more than 100 usable cadences');
    assert.ok(['PDCSAP_FLUX', 'SAP_FLUX'].includes(result.fluxName));
    assert.ok(result.points.every(point => Number.isFinite(point.t) && Number.isFinite(point.y)));
    const bls = searchBLS(result.points);
    console.log(`Parsed MAST FITS: ${result.total} cadences; ${result.points.length} retained; flux=${result.fluxName}; mask=${result.qualityMask}; BLS=${bls.status}; validation=${bls.validation || 'not-applicable'}${bls.status === 'candidate' ? `; period=${bls.period}; SNR=${bls.snr}` : ''}`);
  } finally {
    clearTimeout(timeout);
  }
}, { timeout: 120000 });

test('checks whether MAST exposes multiple real TESS sectors for the same TIC target', async (t) => {
  const tic = '25155310';
  const request = {
    service: 'Mast.Caom.Filtered',
    format: 'json',
    params: {
      columns: '*',
      filters: [
        { paramName: 'target_name', values: ['TIC ' + tic], separator: ',' },
        { paramName: 'obs_collection', values: ['TESS'], separator: ',' },
        { paramName: 'dataproduct_type', values: ['timeseries'], separator: ',' }
      ]
    }
  };
  const searchResponse = await fetch('https://mast.stsci.edu/api/v0/invoke', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'request=' + encodeURIComponent(JSON.stringify(request)) + '&format=json',
    signal: AbortSignal.timeout(30000)
  });
  assert.equal(searchResponse.ok, true, 'MAST observation search failed');
  const searchPayload = await searchResponse.json();
  assert.notEqual(searchPayload.status, 'ERROR', searchPayload.msg || 'MAST search returned an error');
  const observations = Array.isArray(searchPayload) ? searchPayload : (searchPayload.data || []);
  if (observations.length < 2) {
    t.skip(`MAST returned ${observations.length} observation(s) for TIC ${tic}; multi-sector comparison cannot be evaluated with this query. The independent real-FITS parsing and BLS smoke test still runs above.`);
    return;
  }

  const parsedSectors = [];
  for (const observation of observations) {
    if (parsedSectors.length >= 3) break;
    const obsid = observation.obsid;
    if (!obsid) continue;
    const productRequest = {
      service: 'Mast.Caom.Products',
      format: 'json',
      params: { obsid }
    };
    const productResponse = await fetch('https://mast.stsci.edu/api/v0/invoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'request=' + encodeURIComponent(JSON.stringify(productRequest)) + '&format=json',
      signal: AbortSignal.timeout(30000)
    });
    if (!productResponse.ok) continue;
    const productPayload = await productResponse.json();
    if (productPayload.status === 'ERROR') continue;
    const products = Array.isArray(productPayload) ? productPayload : (productPayload.data || []);
    const product = products.find(item => String(item.productFilename || '').toLowerCase().endsWith('_lc.fits') && item.dataURI);
    if (!product) continue;
    const fileResponse = await fetch('https://mast.stsci.edu/api/v0.1/Download/file?uri=' + encodeURIComponent(product.dataURI), { signal: AbortSignal.timeout(30000) });
    if (!fileResponse.ok) continue;
    const result = parseTessFits(await fileResponse.arrayBuffer());
    assert.ok(result.points.length > 100, 'Expected usable cadences in ' + product.productFilename);
    const bls = searchBLS(result.points);
    parsedSectors.push({
      obsid,
      sector: observation.sequence_number,
      filename: product.productFilename,
      cadences: result.points.length,
      fluxName: result.fluxName,
      blsStatus: bls.status,
      candidatePeriod: bls.status === 'candidate' ? Number(bls.period.toFixed(5)) : null,
      candidateSnr: bls.status === 'candidate' ? Number(bls.snr.toFixed(2)) : null,
      validation: bls.validation || 'not-applicable'
    });
  }
  if (parsedSectors.length < 2) {
    t.skip(`MAST listed ${observations.length} observation(s), but only ${parsedSectors.length} downloadable light curve(s) could be parsed. Multi-sector comparison remains unverified.`);
    return;
  }
  console.log('Parsed multiple MAST curves for TIC ' + tic + ': ' + JSON.stringify(parsedSectors));
}, { timeout: 180000 });
