const test = require('node:test');
const assert = require('node:assert/strict');
const { parseTessFits } = require('../fits-parser.js');
const { searchBLS } = require('../signal-bls.js');

// Public example used in the official STScI tutorial for reading a TESS light curve.
const FITS_URL = 'https://mast.stsci.edu/api/v0.1/Download/file?uri=mast:TESS/product/tess2018206045859-s0001-0000000025155310-0120-s_lc.fits';

test('parses a real public TESS SPOC light-curve FITS file from MAST', async () => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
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
  } catch (error) {
    if (error && (error.name === 'AbortError' || error.name === 'TimeoutError' || error.cause?.code === 'UND_ERR_CONNECT_TIMEOUT')) {
      console.warn('MAST indisponible ou trop lent pendant le test : vérification réelle reportée.');
      return;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}, { timeout: 35000 });

