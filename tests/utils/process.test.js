const {
  validateProcess,
  randomProcesses,
  nextProcessPid,
  pidColor,
  PALETTE,
  MAX_PROCESSES
} = require('../../utils/process');

function hexToRelativeLuminance(hex) {
  const channels = [1, 3, 5].map((offset) => {
    const s = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatioAgainstWhite(hex) {
  const lum = hexToRelativeLuminance(hex);
  return (1.0 + 0.05) / (lum + 0.05);
}

describe('PALETTE', () => {
  test('contains exactly 10 colors', () => {
    expect(PALETTE).toHaveLength(10);
    for (const c of PALETTE) {
      expect(c).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  test('every swatch achieves WCAG AA (>= 4.5:1) contrast against #ffffff', () => {
    for (const c of PALETTE) {
      expect(contrastRatioAgainstWhite(c)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('pidColor', () => {
  test('returns a valid palette color', () => {
    expect(PALETTE).toContain(pidColor('P1'));
    expect(PALETTE).toContain(pidColor('P100'));
  });

  test('same pid yields same color (deterministic)', () => {
    expect(pidColor('P1')).toBe(pidColor('P1'));
  });

  test('different pids distribute across palette', () => {
    const seen = new Set();
    for (let i = 1; i <= 20; i++) {
      seen.add(pidColor('P' + i));
    }
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });
});

describe('validateProcess', () => {
  const empty = [];
  test('accepts a valid process', () => {
    const r = validateProcess({ pid: 'P1', arrival: 0, burst: 5 }, empty);
    expect(r.valid).toBe(true);
    expect(r.errors).toEqual([]);
  });

  test('rejects missing pid', () => {
    const r = validateProcess({ pid: '', arrival: 0, burst: 5 }, empty);
    expect(r.valid).toBe(false);
    expect(r.errors.length).toBeGreaterThan(0);
  });

  test('rejects negative arrival', () => {
    const r = validateProcess({ pid: 'P1', arrival: -1, burst: 5 }, empty);
    expect(r.valid).toBe(false);
  });

  test('rejects non-integer arrival', () => {
    const r = validateProcess({ pid: 'P1', arrival: 1.5, burst: 5 }, empty);
    expect(r.valid).toBe(false);
  });

  test('rejects burst <= 0', () => {
    expect(validateProcess({ pid: 'P1', arrival: 0, burst: 0 }, empty).valid).toBe(false);
    expect(validateProcess({ pid: 'P1', arrival: 0, burst: -1 }, empty).valid).toBe(false);
  });

  test('rejects non-integer burst', () => {
    const r = validateProcess({ pid: 'P1', arrival: 0, burst: 3.5 }, empty);
    expect(r.valid).toBe(false);
  });

  test('rejects duplicate pid against existing processes', () => {
    const existing = [{ pid: 'P1', arrival: 0, burst: 5 }];
    const r = validateProcess({ pid: 'P1', arrival: 2, burst: 3 }, existing);
    expect(r.valid).toBe(false);
    expect(r.errors.some(e => e.indexOf('重复') !== -1 || e.indexOf('重复') !== -1)).toBe(true);
  });

  test('rejects duplicate pid within the same input (non-array, single check)', () => {
    const existing = [{ pid: 'P2', arrival: 0, burst: 5 }];
    const r = validateProcess({ pid: 'P2', arrival: 2, burst: 3 }, existing);
    expect(r.valid).toBe(false);
  });
});

describe('randomProcesses', () => {
  test('returns n processes', () => {
    const ps = randomProcesses(5);
    expect(ps).toHaveLength(5);
  });

  test('each process has unique pid matching P1..Pn', () => {
    const ps = randomProcesses(5);
    const pids = ps.map(p => p.pid);
    expect(new Set(pids).size).toBe(5);
    expect(pids.sort()).toEqual(['P1', 'P2', 'P3', 'P4', 'P5']);
  });

  test('arrival and burst are within expected ranges', () => {
    const ps = randomProcesses(50);
    for (const p of ps) {
      expect(p.arrival).toBeGreaterThanOrEqual(0);
      expect(p.arrival).toBeLessThanOrEqual(10);
      expect(p.burst).toBeGreaterThanOrEqual(1);
      expect(p.burst).toBeLessThanOrEqual(10);
      expect(Number.isInteger(p.arrival)).toBe(true);
      expect(Number.isInteger(p.burst)).toBe(true);
    }
  });
});

describe('nextProcessPid', () => {
  test('never collides with existing PIDs after deleting middle process (takes max+1)', () => {
    const existing = [
      { pid: 'P1', arrival: 0, burst: 2 },
      { pid: 'P3', arrival: 1, burst: 3 }
    ];
    expect(nextProcessPid(existing)).toBe('P4');
  });

  test('picks next free PID when sequential', () => {
    const existing = [
      { pid: 'P1', arrival: 0, burst: 2 },
      { pid: 'P2', arrival: 1, burst: 3 }
    ];
    expect(nextProcessPid(existing)).toBe('P3');
  });
});

describe('MAX_PROCESSES', () => {
  test('is 10', () => {
    expect(MAX_PROCESSES).toBe(10);
  });
});
