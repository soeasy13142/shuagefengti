const { fragment, randomId } = require('../../utils/ip-fragment');

describe('randomId', () => {
  test('returns string starting with 0x', () => {
    expect(randomId()).toMatch(/^0x[0-9a-f]{4}$/);
  });

  test('returns different values on successive calls', () => {
    const id1 = randomId();
    const id2 = randomId();
    expect(id1).not.toBe(id2);
  });
});

describe('fragment', () => {
  test('single fragment when datagramSize <= MTU', () => {
    const result = fragment(1000, 1500);
    expect(result.totalFragments).toBe(1);
    expect(result.fragments[0].dataStart).toBe(0);
    expect(result.fragments[0].dataEnd).toBe(999);
    expect(result.fragments[0].dataLength).toBe(1000);
    expect(result.fragments[0].mf).toBe(false);
    expect(result.fragments[0].offset).toBe(0);
    expect(result.payloadPerFragment).toBe(1480); // 1500 - 20
  });

  test('fragments when datagramSize > MTU with RFC 791 8-byte aligned payload', () => {
    const result = fragment(3000, 1000);
    // payloadPerFragment = floor((1000 - 20) / 8) * 8 = 976
    // ceil(3000/976) = 4 fragments
    expect(result.totalFragments).toBe(4);
    expect(result.payloadPerFragment).toBe(976);

    // 第一片: 0~975 (976 bytes)
    expect(result.fragments[0].dataStart).toBe(0);
    expect(result.fragments[0].dataEnd).toBe(975);
    expect(result.fragments[0].dataLength).toBe(976);
    expect(result.fragments[0].mf).toBe(true);
    expect(result.fragments[0].offset).toBe(0);

    // 第二片: 976~1951
    expect(result.fragments[1].dataStart).toBe(976);
    expect(result.fragments[1].dataEnd).toBe(1951);
    expect(result.fragments[1].dataLength).toBe(976);
    expect(result.fragments[1].mf).toBe(true);
    expect(result.fragments[1].offset).toBe(122); // 976 / 8

    // 第三片: 1952~2927
    expect(result.fragments[2].dataStart).toBe(1952);
    expect(result.fragments[2].dataEnd).toBe(2927);
    expect(result.fragments[2].dataLength).toBe(976);
    expect(result.fragments[2].mf).toBe(true);
    expect(result.fragments[2].offset).toBe(244); // 1952 / 8

    // 第四片: 2928~2999
    expect(result.fragments[3].dataStart).toBe(2928);
    expect(result.fragments[3].dataEnd).toBe(2999);
    expect(result.fragments[3].dataLength).toBe(72);
    expect(result.fragments[3].mf).toBe(false);
    expect(result.fragments[3].offset).toBe(366); // 2928 / 8
  });

  test('all fragments share same ID', () => {
    const result = fragment(3000, 1000);
    const id = result.fragments[0].id;
    result.fragments.forEach(function(f) {
      expect(f.id).toBe(id);
    });
  });

  test('offset is exact 8-byte aligned (offset * 8 === dataStart)', () => {
    const result = fragment(4000, 1000);
    result.fragments.forEach(function(f) {
      expect(f.offset * 8).toBe(f.dataStart);
      expect(f.offsetBytes).toBe(f.dataStart);
    });
  });

  test('last fragment has mf = false, others have mf = true', () => {
    const result = fragment(2500, 1000);
    for (let i = 0; i < result.totalFragments - 1; i++) {
      expect(result.fragments[i].mf).toBe(true);
    }
    expect(result.fragments[result.totalFragments - 1].mf).toBe(false);
  });

  test('exact multiple of aligned MTU payload', () => {
    const result = fragment(1952, 1000); // 1952 / 976 = 2 exactly
    expect(result.totalFragments).toBe(2);
    expect(result.fragments[0].dataLength).toBe(976);
    expect(result.fragments[1].dataLength).toBe(976);
    expect(result.fragments[1].mf).toBe(false);
  });

  test('datagramSize equals MTU exactly', () => {
    const result = fragment(1000, 1000);
    // payload = 1000 - 20 = 980, so 1000 bytes need ceil(1000/980) = 2 fragments
    expect(result.totalFragments).toBe(2);
  });

  test('clamp datagramSize to 65535', () => {
    const result = fragment(100000, 1500);
    expect(result.totalBytes).toBe(65535);
  });

  test('clamp MTU to minimum 68', () => {
    const result = fragment(1000, 50);
    expect(result.mtu).toBe(68);
    expect(result.headerSize).toBe(20);
    expect(result.payloadPerFragment).toBe(48); // 68 - 20
  });

  test('edge: minimum MTU 68 with small datagram', () => {
    const result = fragment(100, 68);
    expect(result.payloadPerFragment).toBe(48);
    expect(result.totalFragments).toBe(Math.ceil(100 / 48));
  });

  test('edge: datagramSize exactly 100 (minimum slider)', () => {
    const result = fragment(100, 1500);
    expect(result.totalFragments).toBe(1);
    expect(result.fragments[0].dataLength).toBe(100);
  });
});
