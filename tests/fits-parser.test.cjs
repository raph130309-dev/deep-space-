const test = require('node:test');
const assert = require('node:assert/strict');
const { parseTessFits } = require('../fits-parser.js');

function card(key, value) {
  const raw = value === undefined ? key : key.padEnd(8) + '= ' + String(value);
  return raw.padEnd(80, ' ').slice(0, 80);
}
function header(cards) {
  const text = [...cards, card('END')].join('');
  return Buffer.from(text.padEnd(Math.ceil(text.length / 2880) * 2880, ' '), 'ascii');
}
function makeFits() {
  const primary = header([
    card('SIMPLE', 'T'), card('BITPIX', 8), card('NAXIS', 0), card('EXTEND', 'T')
  ]);
  const rows = 12, rowLength = 16;
  const extension = header([
    card('XTENSION', "'BINTABLE'"), card('BITPIX', 8), card('NAXIS', 2),
    card('NAXIS1', rowLength), card('NAXIS2', rows), card('PCOUNT', 0),
    card('GCOUNT', 1), card('TFIELDS', 3),
    card('TTYPE1', "'TIME'"), card('TFORM1', "'D'"),
    card('TTYPE2', "'PDCSAP_FLUX'"), card('TFORM2', "'E'"),
    card('TTYPE3', "'QUALITY'"), card('TFORM3', "'J'")
  ]);
  const data = Buffer.alloc(rows * rowLength);
  for (let n = 0; n < rows; n++) {
    const offset = n * rowLength;
    data.writeDoubleBE(1500 + n / 48, offset);
    data.writeFloatBE(n === 4 ? NaN : 1000 - n, offset + 8);
    data.writeInt32BE(n === 2 ? 1 : 0, offset + 12);
  }
  return Buffer.concat([primary, extension, data]);
}

test('reads SPOC-like TIME, PDCSAP_FLUX and QUALITY columns', () => {
  const result = parseTessFits(makeFits());
  assert.equal(result.total, 12);
  assert.equal(result.fluxName, 'PDCSAP_FLUX');
  assert.equal(result.rejectedQuality, 1);
  assert.equal(result.rejectedNaN, 1);
  assert.equal(result.points.length, 10);
  assert.equal(result.points[0].t, 1500);
  assert.equal(result.points[0].y, 1000);
  assert.ok(result.points.every(point => point.quality === 0));
});

test('rejects a FITS file without the required light-curve columns', () => {
  const broken = Buffer.alloc(2880);
  assert.throws(() => parseTessFits(broken), /BINTABLE/);
});

test('rejects a file with too few valid cadences', () => {
  const buffer = makeFits();
  // Keep the fixture structurally valid but mark almost all cadences as bad quality.
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const marker = buffer.indexOf(Buffer.from('XTENSION'));
  assert.ok(marker >= 0);
  const headerEnd = 5760;
  for (let n = 0; n < 8; n++) view.setInt32(headerEnd + n * 16 + 12, 1, false);
  assert.throws(() => parseTessFits(buffer), /Moins de 10 mesures valides/);
});
