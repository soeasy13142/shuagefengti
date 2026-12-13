/**
 * SHA-256 avalanche effect tools.
 *
 * Compares hash outputs of two inputs differing by 1 bit.
 * Expected: ~128 of 256 bits differ (50%), per diffusion property.
 */

const { sha256, sha256Bytes } = require('./sha256');
const { hammingDistance } = require('./sha256-trace');
const { utf8Encode } = require('./encoding');

/**
 * Flip bit 0 of the first byte of the UTF-8 encoding.
 *
 * @param {string} text
 * @param {'utf-8'} [encoding]
 * @returns {{ original: Uint8Array, flipped: Uint8Array, originalStr: string, flippedStr: string, flippedDisplay: string, flippedBitOffset: number }}
 */
function flipFirstBit(text, encoding) {
  if (encoding && encoding !== 'utf-8') {
    throw new Error('Only utf-8 encoding is supported');
  }
  const original = utf8Encode(text);
  if (original.length === 0) {
    throw new Error('Cannot flip bit of empty input');
  }
  const flipped = new Uint8Array(original);
  flipped[0] = flipped[0] ^ 0x01;  // XOR with bit 0

  let isPrintableAscii = true;
  let flippedStr = '';
  for (let i = 0; i < flipped.length; i++) {
    if (flipped[i] < 0x20 || flipped[i] > 0x7e) {
      isPrintableAscii = false;
    }
    flippedStr += String.fromCharCode(flipped[i]);
  }
  const origHex = '0x' + original[0].toString(16).toUpperCase().padStart(2, '0');
  const flipHex = '0x' + flipped[0].toString(16).toUpperCase().padStart(2, '0');
  const flippedDisplay = isPrintableAscii
    ? '"' + flippedStr + '"'
    : 'UTF-8 首字节 ' + origHex + ' → ' + flipHex + '（翻转 1 bit）';

  return {
    original: original,
    flipped: flipped,
    originalStr: text,
    flippedStr: flippedStr,
    flippedDisplay: flippedDisplay,
    flippedBitOffset: 0
  };
}

/**
 * Compute avalanche effect between two inputs (strings or raw Uint8Array bytes).
 *
 * @param {string|Uint8Array} originalInput
 * @param {string|Uint8Array} flippedInput
 * @param {'utf-8'} [encoding]
 * @returns {{ originalHash: string, flippedHash: string, bitDistance: number, diffRatio: number }}
 */
function avalancheReport(originalInput, flippedInput, encoding) {
  if (encoding && encoding !== 'utf-8') {
    throw new Error('Only utf-8 encoding is supported');
  }
  const originalHash = originalInput instanceof Uint8Array
    ? sha256Bytes(originalInput)
    : sha256(originalInput, 'utf-8');
  const flippedHash = flippedInput instanceof Uint8Array
    ? sha256Bytes(flippedInput)
    : sha256(flippedInput, 'utf-8');
  const bitDistance = hammingDistance(originalHash, flippedHash);
  const diffRatio = bitDistance / 256;
  return {
    originalHash,
    flippedHash,
    bitDistance,
    diffRatio
  };
}

module.exports = {
  flipFirstBit,
  avalancheReport
};
