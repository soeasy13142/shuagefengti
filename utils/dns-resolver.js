/**
 * DNS 解析器（纯函数 step 生成器）
 *
 * 输入 { domain, scenario, cache, now } → step[]
 * 不发起任何网络请求；所有数据来自 utils/dns-data.js 内置。
 *
 * 三种场景：
 * - `'first'`：完整 8 步递归链路（client → resolver → root → tld → auth → client）
 * - `'cached'`：本地缓存命中（1 步 `cacheHit`）；若未命中则降级为首次查询
 * - `'cname'`：CNAME 链（仅当 domain 以 `www.` 开头且 target 在权威表中）
 *
 * Step 数据结构（详见 README §DNS Step）：
 * @typedef {Object} DnsStep
 * @property {number} step            步骤序号（从 1 起）
 * @property {string} from            源泳道 key: 'client' | 'resolver' | 'root' | 'tld' | 'auth'
 * @property {string} to              目标泳道 key（同上）
 * @property {string} type            消息类型: 'query' | 'response' | 'cacheHit' | 'error'
 * @property {Object} payload         报文内容（header / question / answer / error）
 * @property {number} durationMs      持续时间（ms）
 * @property {string} explanation     教学讲解
 * @property {string} [examTip]       考试小贴士（可选）
 * @property {string[]} highlight     高亮字段 key（如 'qname' / 'rdata' / 'ttl'）
 */

const { DEFAULT_TTL } = require('./dns-cache');
const {
  DNS_TLD_SERVERS,
  DNS_AUTHORITATIVE_SERVERS
} = require('./dns-data');

/**
 * 域名格式正则（RFC 1035 简化版）：
 * - 每个 label 以字母/数字开头结尾，中间允许 `-`，长度 1-63
 * - 至少一个 label，最后一个 label（TLD）必须全字母且 ≥2 字符
 * @type {RegExp}
 */
const DOMAIN_REGEX = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;

/**
 * 校验域名格式是否合法（RFC 1035 简化版）。
 *
 * @param {string} domain 待校验的域名
 * @returns {boolean} 合法返回 true；非字符串或格式不合法返回 false
 */
function validateDomain(domain) {
  if (typeof domain !== 'string') return false;
  return DOMAIN_REGEX.test(domain.trim());
}

/**
 * 生成 DNS 解析步骤序列（核心入口）。
 *
 * - 非法域名：返回 1 步 `error`
 * - 缓存命中（且场景不为 `'first'`）：返回 1 步 `cacheHit`
 * - CNAME 场景（domain 以 `www.` 开头）：返回 6 步 CNAME 链
 * - 其他：返回 8 步完整递归链路（client → resolver → root → tld → auth → resolver → client）
 *
 * 副作用：成功路径会写入 `cache`（write-through）。
 *
 * @param {Object} args
 * @param {string} args.domain         查询域名（须通过 `validateDomain`）
 * @param {'first'|'cached'|'cname'} [args.scenario='first'] 查询场景
 * @param {LRUCache} args.cache        LRU 缓存实例（write-through 写入 + cacheHit 读取）
 * @param {number} [args.now]          当前时间戳（秒），便于测试；默认 `Math.floor(Date.now()/1000)`
 * @returns {DnsStep[]} step 数组
 */
function resolveSteps({ domain, scenario = 'first', cache, now = Math.floor(Date.now() / 1000) }) {
  if (!validateDomain(domain)) {
    return [{
      step: 1,
      from: 'client',
      to: 'client',
      type: 'error',
      payload: { error: '域名格式非法' },
      durationMs: 0,
      explanation: `非法域名：${domain}`,
      highlight: []
    }];
  }

  const normalizedDomain = domain.trim().toLowerCase();

  // 场景 1：缓存命中
  const cacheMeta = typeof cache.getWithMeta === 'function'
    ? cache.getWithMeta(normalizedDomain, now)
    : (() => {
        const val = cache.get(normalizedDomain, now);
        return val ? { value: val, remainingTtl: val.ttl || DEFAULT_TTL } : null;
      })();
  if (cacheMeta && scenario !== 'first') {
    const cached = cacheMeta.value;
    const baseTtl = cached.ttl || DEFAULT_TTL;
    const remainingTtl = Math.min(baseTtl, Math.max(0, cacheMeta.remainingTtl));
    return [{
      step: 1,
      from: 'resolver',
      to: 'client',
      type: 'cacheHit',
      payload: {
        header: { id: nextQueryId(), rd: true, ra: true, qdcount: 1, ancount: 1 },
        answer: {
          name: normalizedDomain,
          type: 'A',
          class: 'IN',
          ttl: remainingTtl,
          rdata: cached.ip
        }
      },
      durationMs: 5,
      explanation: `命中本地缓存，TTL 还剩 ${remainingTtl} 秒`,
      examTip: 'TTL 设太长，记录改了不会马上生效；设太短又会频繁查上级服务器。',
      highlight: ['ttl', 'rdata']
    }];
  }

  // 场景 2：CNAME 链
  if (scenario === 'cname' && normalizedDomain.startsWith('www.')) {
    const target = normalizedDomain.slice(4);
    const authInfo = DNS_AUTHORITATIVE_SERVERS[target];
    if (!authInfo) {
      return [{
        step: 1, from: 'client', to: 'client', type: 'error',
        payload: { error: 'CNAME 目标未覆盖' }, durationMs: 0,
        explanation: `CNAME 目标 ${target} 未在演示数据中`, highlight: []
      }];
    }
    return buildCnameSteps({ domain: normalizedDomain, target, authInfo, now });
  }

  // 场景 0：首次查询完整链路
  return buildFirstQuerySteps({ domain: normalizedDomain, now, cache });
}

/* ── 内部辅助函数 ── */

/** @private 自增的 16 位查询 ID（模拟真实 DNS header.id） */
let _queryId = 0;
function nextQueryId() {
  _queryId = (_queryId + 1) & 0xffff;
  return _queryId;
}

/**
 * 提取域名 TLD（小写）。
 * @param {string} domain
 * @returns {string} TLD（例如 'com' / 'org' / 'cn'）
 * @private
 */
function getTld(domain) {
  const parts = domain.split('.');
  return parts[parts.length - 1].toLowerCase();
}

/**
 * 构建 DNS query payload（复用模式：query 报文）。
 *
 * @param {number} id 查询 ID
 * @param {string} domain 查询域名
 * @returns {{ header: Object, question: Object }}
 * @private
 */
function _makeQueryPayload(id, domain, rd = true) {
  return {
    header: { id, rd, ra: false, qdcount: 1, ancount: 0 },
    question: { qname: domain, qtype: 'A', qclass: 'IN' }
  };
}

function _makeResponsePayload(id, name, type, classVal, ttl, rdata, opts = {}) {
  const rd = opts.rd !== undefined ? opts.rd : false;
  const ra = opts.ra !== undefined ? opts.ra : false;
  const ancount = opts.ancount !== undefined ? opts.ancount : 1;
  return {
    header: { id, rd, ra, qdcount: 1, ancount },
    answer: { name, type, class: classVal, ttl, rdata }
  };
}

function _buildRootQuerySteps({ domain, id, useFallback, tldInfo }, stepNum) {
  const steps = [];

  // 1. Client → Resolver (recursive query: RD=1)
  steps.push({
    step: ++stepNum, from: 'client', to: 'resolver', type: 'query',
    payload: _makeQueryPayload(id, domain, true),
    durationMs: 20,
    explanation: '客户端向本地递归解析器发起递归查询（RD=1）',
    highlight: ['qname']
  });

  // 2. Resolver → Root (iterative query: RD=0)
  steps.push({
    step: ++stepNum, from: 'resolver', to: 'root', type: 'query',
    payload: _makeQueryPayload(id, domain, false),
    durationMs: 50,
    explanation: '解析器向根服务器发起迭代查询（RD=0）',
    examTip: '全球 13 组根服务器，由 a.root-servers.net 至 m.root-servers.net。',
    highlight: ['qname']
  });

  // 3. Root → Resolver (referral response: RA=0, ANCOUNT=0)
  steps.push({
    step: stepNum + 1, from: 'root', to: 'resolver', type: 'response',
    payload: _makeResponsePayload(
      id, domain, 'NS', 'IN', 172800,
      useFallback ? `${tldInfo.name}（fallback）` : tldInfo.name,
      { rd: false, ra: false, ancount: 0 }
    ),
    durationMs: 80,
    explanation: useFallback
      ? `根服务器返回 .com TLD 服务器列表（演示模式：TLD .${getTld(domain)} 未覆盖）`
      : `根服务器返回 .${getTld(domain)} TLD 服务器列表`,
    highlight: ['rdata']
  });

  return steps;
}

function _buildTldQuerySteps({ domain, id, authInfo }, stepNum) {
  const steps = [];

  // 4. Resolver → TLD (iterative query: RD=0)
  steps.push({
    step: ++stepNum, from: 'resolver', to: 'tld', type: 'query',
    payload: _makeQueryPayload(id, domain, false),
    durationMs: 60,
    explanation: '解析器向 TLD 服务器发起迭代查询（RD=0）',
    highlight: ['qname']
  });

  // 5. TLD → Resolver (referral response: RA=0, ANCOUNT=0)
  steps.push({
    step: stepNum + 1, from: 'tld', to: 'resolver', type: 'response',
    payload: _makeResponsePayload(id, domain, 'NS', 'IN', 86400, authInfo.name, { rd: false, ra: false, ancount: 0 }),
    durationMs: 90,
    explanation: `TLD 服务器返回 ${domain} 的权威 NS 记录`,
    highlight: ['rdata']
  });

  return steps;
}

function _buildAuthQuerySteps({ domain, id, authInfo, now, cache }, stepNum) {
  const steps = [];

  // 6. Resolver → Auth (iterative query: RD=0)
  steps.push({
    step: ++stepNum, from: 'resolver', to: 'auth', type: 'query',
    payload: _makeQueryPayload(id, domain, false),
    durationMs: 70,
    explanation: '解析器向权威服务器发起迭代查询（RD=0）',
    highlight: ['qname']
  });

  // 7. Auth → Resolver (authoritative answer: RA=0, ANCOUNT=1)
  steps.push({
    step: ++stepNum, from: 'auth', to: 'resolver', type: 'response',
    payload: _makeResponsePayload(id, domain, 'A', 'IN', 86400, authInfo.ipv4, { rd: false, ra: false, ancount: 1 }),
    durationMs: 100,
    explanation: `权威服务器返回 A 记录：${authInfo.ipv4}`,
    examTip: 'A 记录将域名映射到 IPv4 地址；AAAA 记录映射到 IPv6。',
    highlight: ['rdata']
  });

  // 8. Resolver → Client (recursive response: RD=1, RA=1 + write-through cache with now)
  cache.set(domain, { ip: authInfo.ipv4, ttl: 86400 }, 86400, now);
  steps.push({
    step: stepNum + 1, from: 'resolver', to: 'client', type: 'response',
    payload: _makeResponsePayload(id, domain, 'A', 'IN', 86400, authInfo.ipv4, { rd: true, ra: true, ancount: 1 }),
    durationMs: 10,
    explanation: '解析器返回最终结果给客户端，并写入缓存（TTL=86400）',
    examTip: '缓存 TTL 由权威 NS 决定，影响后续查询是否命中本地。',
    highlight: ['rdata', 'ttl']
  });

  return steps;
}

/**
 * 构建首次查询的 8 步完整链路。
 * TLD 未覆盖时降级为 `.com`，并在第 3 步说明演示模式。
 *
 * @param {Object} args
 * @param {string} args.domain
 * @param {number} args.now
 * @param {LRUCache} args.cache  会写入最终 A 记录（write-through）
 * @returns {DnsStep[]}
 * @private
 */
function buildFirstQuerySteps({ domain, now, cache }) {
  const tld = getTld(domain);
  const tldServers = DNS_TLD_SERVERS[tld];
  const useFallback = !tldServers;
  const tldInfo = useFallback
    ? DNS_TLD_SERVERS.com[0]
    : tldServers[0];
  const authInfo = DNS_AUTHORITATIVE_SERVERS[domain] ||
                   DNS_AUTHORITATIVE_SERVERS['example.com'];

  const id = nextQueryId();
  let stepNum = 0;

  const rootSteps = _buildRootQuerySteps({ domain, id, useFallback, tldInfo }, stepNum);
  stepNum = rootSteps[rootSteps.length - 1].step;
  const tldSteps = _buildTldQuerySteps({ domain, id, authInfo }, stepNum);
  stepNum = tldSteps[tldSteps.length - 1].step;
  const authSteps = _buildAuthQuerySteps({ domain, id, authInfo, now, cache }, stepNum);

  return [...rootSteps, ...tldSteps, ...authSteps];
}

/**
 * 构建 CNAME 链的 6 步（www.<target> 场景）。
 * 简化模型：1 条 CNAME → 1 条 A 记录，不递归解析完整链路。
 *
 * @param {Object} args
 * @param {string} args.domain   原始域名（如 'www.example.com'）
 * @param {string} args.target   CNAME 目标（如 'example.com'）
 * @param {{name:string,ipv4:string}} args.authInfo  权威信息
 * @param {number} args.now 当前时间戳
 * @returns {DnsStep[]}
 * @private
 */
function buildCnameSteps({ domain, target, authInfo }) {
  const id = nextQueryId();
  let stepNum = 0;

  const querySteps = _buildCnameQuerySteps({ domain, target, id, authInfo }, stepNum);
  stepNum = querySteps[querySteps.length - 1].step;
  const resolutionSteps = _buildCnameResolutionSteps({ domain, target, id, authInfo }, stepNum);

  return [...querySteps, ...resolutionSteps];
}

/**
 * 构建 CNAME 查询步骤 1-3（client → resolver → auth → resolver）。
 *
 * @param {Object} args
 * @param {string} args.domain
 * @param {string} args.target
 * @param {number} args.id Query ID
 * @param {{name:string,ipv4:string}} args.authInfo 权威信息
 * @param {number} stepNum 上一个步骤号
 * @returns {DnsStep[]}
 * @private
 */
function _buildCnameQuerySteps({ domain, target, id }, stepNum) {
  const steps = [];

  // 1. Client → Resolver
  steps.push({
    step: ++stepNum, from: 'client', to: 'resolver', type: 'query',
    payload: _makeQueryPayload(id, domain, true),
    durationMs: 20,
    explanation: `客户端查询 ${domain}`,
    highlight: ['qname']
  });

  // 2. Resolver → Auth (向权威查询 www 记录)
  steps.push({
    step: ++stepNum, from: 'resolver', to: 'auth', type: 'query',
    payload: _makeQueryPayload(id, domain, false),
    durationMs: 70,
    explanation: '解析器向权威服务器查询 www 子域',
    highlight: ['qname']
  });

  // 3. Auth → Resolver (返回 CNAME)
  steps.push({
    step: stepNum + 1, from: 'auth', to: 'resolver', type: 'response',
    payload: _makeResponsePayload(id, domain, 'CNAME', 'IN', 3600, target, { rd: false, ra: false, ancount: 1 }),
    durationMs: 100,
    explanation: `权威服务器返回 CNAME：${domain} → ${target}`,
    examTip: 'CNAME（Canonical Name）将一个域名指向另一个域名，常用于 CDN / 别名。',
    highlight: ['rdata']
  });

  return steps;
}

function _buildCnameResolutionSteps({ domain, target, id, authInfo }, stepNum) {
  const steps = [];

  // 4. Resolver → Auth (再查 target)
  steps.push({
    step: ++stepNum, from: 'resolver', to: 'auth', type: 'query',
    payload: _makeQueryPayload(id, target, false),
    durationMs: 70,
    explanation: `解析器继续查询 CNAME 目标 ${target}`,
    highlight: ['qname']
  });

  // 5. Auth → Resolver (返回 target 的 A 记录)
  steps.push({
    step: ++stepNum, from: 'auth', to: 'resolver', type: 'response',
    payload: _makeResponsePayload(id, target, 'A', 'IN', 86400, authInfo.ipv4, { rd: false, ra: false, ancount: 1 }),
    durationMs: 100,
    explanation: `权威服务器返回 A 记录：${authInfo.ipv4}`,
    highlight: ['rdata']
  });

  // 6. Resolver → Client (返回最终结果)
  steps.push({
    step: stepNum + 1, from: 'resolver', to: 'client', type: 'response',
    payload: _makeResponsePayload(id, domain, 'A', 'IN', 86400, authInfo.ipv4, { rd: true, ra: true, ancount: 1 }),
    durationMs: 10,
    explanation: '解析器返回最终结果',
    highlight: ['rdata']
  });

  return steps;
}

module.exports = {
  resolveSteps,
  validateDomain
};
