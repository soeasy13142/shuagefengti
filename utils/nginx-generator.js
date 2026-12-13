/**
 * Nginx Config Generator
 *
 * Pure functions: generateConfig(inputs) → string, validateInputs(inputs) → errors[]
 */

/**
 * Mozilla Intermediate cipher profile (broad compatibility)
 */
const CIPHER_PROFILES = {
  intermediate: 'ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:DHE-RSA-AES128-GCM-SHA256:DHE-RSA-AES256-GCM-SHA384',
  modern: 'ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305',
};

const HSTS_MAX_AGE = 31536000;
const MAX_PORT = 65535;
const MAX_DNS_LABEL_LENGTH = 63;
const UNSAFE_DIRECTIVE_RE = /[;{}\r\n]/;
const UNSAFE_DIRECTIVE_MSG = '不能包含 ; { } 或换行符';

/**
 * Strip trailing slash from a path
 * @param {string} str
 * @returns {string}
 */
function _stripTrailingSlash(str) {
  return str.replace(/\/+$/, '');
}

/**
 * Clean serverName: strip protocol, port, path
 * @param {string} name
 * @returns {string}
 */
function _cleanServerName(name) {
  return name
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:[\d]+/, '')
    .trim();
}

/**
 * Generate a single listen directive line
 * @param {object} inputs
 * @param {boolean} ipv6
 * @returns {string}
 */
function _listenLine(inputs, ipv6) {
  const prefix = ipv6 ? 'listen [::]:' : 'listen ';
  const port = String(inputs.listenPort).trim();
  let line = prefix + port;

  if (inputs.enableSSL) {
    line += ' ssl';
    if (inputs.http2Enabled && inputs.nginxVersion === 'legacy') {
      line += ' http2';
    }
  }
  return line + ';';
}

/**
 * Generate the http2 on; directive (nginx >= 1.25.1 modern mode)
 * @param {object} inputs
 * @returns {string}
 */
function _http2Directive(inputs) {
  if (inputs.enableSSL && inputs.http2Enabled && inputs.nginxVersion === 'modern') {
    return '    http2 on;';
  }
  return '';
}

/**
 * Generate the OCSP stapling block
 * @param {object} inputs
 * @returns {string}
 */
function _ocspStapling(inputs) {
  if (!inputs.enableOCSPStapling) return '';
  return [
    '    ssl_stapling on;',
    '    ssl_stapling_verify on;',
    '    ssl_trusted_certificate ' + inputs.sslCertPath + ';',
    '    resolver 8.8.8.8 1.1.1.1;',
  ].join('\n');
}

/**
 * Generate the location / block content
 * @param {object} inputs
 * @returns {string}
 */
function _locationBlock(inputs) {
  const lines = [];
  lines.push('    location / {');

  if (inputs.proxyPass) {
    lines.push('        proxy_pass ' + inputs.proxyPass + ';');
    lines.push('');
    lines.push('        proxy_set_header Host $host;');
    lines.push('        proxy_set_header X-Real-IP $remote_addr;');
    lines.push('        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;');
    lines.push('        proxy_set_header X-Forwarded-Proto $scheme;');
  } else if (inputs.rootDir) {
    lines.push('        try_files $uri $uri/ =404;');
  }

  lines.push('    }');
  return lines.join('\n');
}

/**
 * Generate security header lines
 * @param {object} inputs
 * @returns {string[]}
 */
function _securityHeaders(inputs) {
  const headers = [];
  if (inputs.enableHSTS && inputs.enableSSL) {
    let hsts = 'max-age=' + HSTS_MAX_AGE + '; includeSubDomains';
    if (inputs.hstsPreload) hsts += '; preload';
    headers.push('    add_header Strict-Transport-Security "' + hsts + '" always;');
  }
  if (inputs.enableXContentTypeOptions) {
    headers.push('    add_header X-Content-Type-Options "nosniff" always;');
  }
  if (inputs.enableXFrameOptions) {
    headers.push('    add_header X-Frame-Options "SAMEORIGIN" always;');
  }
  if (inputs.enableReferrerPolicy) {
    headers.push('    add_header Referrer-Policy "strict-origin-when-cross-origin" always;');
  }
  return headers;
}

/**
 * Generate the main server block
 * @param {object} inputs
 * @returns {string}
 */
function _serverBlock(inputs) {
  const lines = [];
  lines.push('server {');

  // Listen
  lines.push('    ' + _listenLine(inputs, false));
  lines.push('    ' + _listenLine(inputs, true));

  // Server name
  const serverName = _cleanServerName(inputs.serverName);
  if (serverName) lines.push('    server_name ' + serverName + ';');

  lines.push('');

  // SSL
  if (inputs.enableSSL) {
    lines.push('    # SSL');
    lines.push('    ssl_certificate ' + inputs.sslCertPath.trim() + ';');
    lines.push('    ssl_certificate_key ' + inputs.sslKeyPath.trim() + ';');
    const protocols = (inputs.sslProtocols || '').trim() || 'TLSv1.2 TLSv1.3';
    lines.push('    ssl_protocols ' + protocols + ';');
    const ciphers = (inputs.sslCiphers || '').trim() || CIPHER_PROFILES[inputs.sslCipherProfile] || CIPHER_PROFILES.intermediate;
    lines.push('    ssl_ciphers ' + ciphers + ';');
    lines.push('    ssl_prefer_server_ciphers off;');
    lines.push('    ssl_session_cache shared:SSL:10m;');
    lines.push('    ssl_session_timeout 1d;');
    const http2 = _http2Directive(inputs);
    if (http2) lines.push(http2);
    const ocsp = _ocspStapling(inputs);
    if (ocsp) lines.push(ocsp);
    lines.push('');
  }

  // Root / Index
  if (inputs.rootDir) {
    lines.push('    root ' + _stripTrailingSlash(inputs.rootDir) + ';');
  }
  if (inputs.indexFiles) {
    lines.push('    index ' + inputs.indexFiles + ';');
  }

  // Location
  if (inputs.rootDir || inputs.proxyPass) {
    lines.push('');
    lines.push(_locationBlock(inputs));
  }

  // Security headers
  const headers = _securityHeaders(inputs);
  if (headers.length > 0) {
    lines.push('');
    lines.push('    # Security');
    headers.forEach(function(h) { lines.push(h); });
  }

  // Client max body size
  if (inputs.clientMaxBodySize) {
    if (!lines.some(function(l) { return l.indexOf('# Security') >= 0; })) {
      lines.push('');
    }
    lines.push('    client_max_body_size ' + inputs.clientMaxBodySize + ';');
  }

  // Logging
  if (inputs.accessLogPath || inputs.errorLogPath) {
    lines.push('');
    lines.push('    # Logging');
    if (inputs.accessLogPath) lines.push('    access_log ' + inputs.accessLogPath + ';');
    if (inputs.errorLogPath) lines.push('    error_log ' + inputs.errorLogPath + ';');
  }

  lines.push('}');
  return lines.join('\n');
}

/**
 * Generate HTTP→HTTPS redirect block
 * @param {object} inputs
 * @returns {string}
 */
function _redirectBlock(inputs) {
  const serverName = _cleanServerName(inputs.serverName);
  return [
    'server {',
    '    listen 80;',
    '    listen [::]:80;',
    '    server_name ' + serverName + ';',
    '    return 301 https://$host$request_uri;',
    '}',
  ].join('\n');
}

/**
 * Generate catch-all default_server block
 * @param {object} inputs
 * @returns {string}
 */
function _catchAllBlock(_inputs) {
  const lines = [];
  // HTTP catch-all
  lines.push('server {');
  lines.push('    listen 80 default_server;');
  lines.push('    listen [::]:80 default_server;');
  lines.push('    server_name _;');
  lines.push('    return 444;');
  lines.push('}');
  lines.push('');
  // HTTPS catch-all
  lines.push('server {');
  lines.push('    listen 443 ssl default_server;');
  lines.push('    listen [::]:443 ssl default_server;');
  lines.push('    server_name _;');
  lines.push('    ssl_reject_handshake on;');
  lines.push('    return 444;');
  lines.push('}');
  return lines.join('\n');
}

/**
 * Generate complete nginx config from inputs
 * @param {object} inputs - Form input values
 * @returns {string} Formatted nginx config
 */
function generateConfig(inputs) {
  const blocks = [];

  if (inputs.enableRedirect && inputs.enableSSL && String(inputs.listenPort).trim() !== '80') {
    blocks.push(_redirectBlock(inputs));
  }

  blocks.push(_serverBlock(inputs));

  if (inputs.enableCatchAll) {
    blocks.push(_catchAllBlock(inputs));
  }

  return blocks.join('\n\n');
}

function _validateServerName(inputs) {
  if (!inputs.serverName || !inputs.serverName.trim()) {
    return [{ field: 'serverName', message: '请输入域名' }];
  }
  if (UNSAFE_DIRECTIVE_RE.test(inputs.serverName)) {
    return [{ field: 'serverName', message: UNSAFE_DIRECTIVE_MSG }];
  }
  const cleaned = _cleanServerName(inputs.serverName);
  if (!cleaned || /[/:?#]/.test(cleaned)) {
    return [{ field: 'serverName', message: '域名格式无效' }];
  }
  const labels = cleaned.split('.');
  for (let i = 0; i < labels.length; i++) {
    if (labels[i] !== '*' && labels[i] !== '_' && labels[i].length > MAX_DNS_LABEL_LENGTH) {
      return [{ field: 'serverName', message: '域名标签不能超过 63 个字符' }];
    }
  }
  return [];
}

function _validateSslFields(inputs) {
  if (!inputs.enableSSL) return [];
  const errors = [];

  if (!inputs.sslCertPath || !inputs.sslCertPath.trim()) {
    errors.push({ field: 'sslCertPath', message: 'HTTPS 需要 SSL 证书路径' });
  } else if (UNSAFE_DIRECTIVE_RE.test(inputs.sslCertPath)) {
    errors.push({ field: 'sslCertPath', message: UNSAFE_DIRECTIVE_MSG });
  } else if (inputs.sslCertPath.trim().charAt(0) !== '/') {
    errors.push({ field: 'sslCertPath', message: '请输入绝对路径' });
  }

  if (!inputs.sslKeyPath || !inputs.sslKeyPath.trim()) {
    errors.push({ field: 'sslKeyPath', message: 'HTTPS 需要 SSL 密钥路径' });
  } else if (UNSAFE_DIRECTIVE_RE.test(inputs.sslKeyPath)) {
    errors.push({ field: 'sslKeyPath', message: UNSAFE_DIRECTIVE_MSG });
  } else if (inputs.sslKeyPath.trim().charAt(0) !== '/') {
    errors.push({ field: 'sslKeyPath', message: '请输入绝对路径' });
  }

  if (typeof inputs.sslProtocols === 'string') {
    if (!inputs.sslProtocols.trim()) {
      errors.push({ field: 'sslProtocols', message: '请指定至少一个 SSL 协议' });
    } else if (UNSAFE_DIRECTIVE_RE.test(inputs.sslProtocols)) {
      errors.push({ field: 'sslProtocols', message: UNSAFE_DIRECTIVE_MSG });
    }
  }

  if (inputs.sslCiphers && UNSAFE_DIRECTIVE_RE.test(inputs.sslCiphers)) {
    errors.push({ field: 'sslCiphers', message: UNSAFE_DIRECTIVE_MSG });
  }

  return errors;
}

function _validateOptionalFields(inputs) {
  const errors = [];

  if (inputs.rootDir) {
    if (UNSAFE_DIRECTIVE_RE.test(inputs.rootDir)) {
      errors.push({ field: 'rootDir', message: UNSAFE_DIRECTIVE_MSG });
    } else if (inputs.rootDir.charAt(0) !== '/') {
      errors.push({ field: 'rootDir', message: '请输入绝对路径，如 /var/www/html' });
    }
  }

  if (inputs.indexFiles && UNSAFE_DIRECTIVE_RE.test(inputs.indexFiles)) {
    errors.push({ field: 'indexFiles', message: UNSAFE_DIRECTIVE_MSG });
  }

  if (inputs.proxyPass) {
    if (UNSAFE_DIRECTIVE_RE.test(inputs.proxyPass)) {
      errors.push({ field: 'proxyPass', message: UNSAFE_DIRECTIVE_MSG });
    } else if (/\s/.test(inputs.proxyPass.trim())) {
      errors.push({ field: 'proxyPass', message: '代理地址不能包含空格' });
    }
  }

  if (inputs.clientMaxBodySize && !/^\d+[kKmMgG]$/.test(inputs.clientMaxBodySize)) {
    errors.push({ field: 'clientMaxBodySize', message: '格式如 10m / 50k / 1g' });
  }

  if (inputs.accessLogPath && UNSAFE_DIRECTIVE_RE.test(inputs.accessLogPath)) {
    errors.push({ field: 'accessLogPath', message: UNSAFE_DIRECTIVE_MSG });
  }

  if (inputs.errorLogPath && UNSAFE_DIRECTIVE_RE.test(inputs.errorLogPath)) {
    errors.push({ field: 'errorLogPath', message: UNSAFE_DIRECTIVE_MSG });
  }

  return errors;
}

/**
 * Validate form inputs
 * @param {object} inputs - Form input values
 * @returns {Array<{field: string, message: string}>} Array of errors, empty if valid
 */
function validateInputs(inputs) {
  let errors = [];

  // serverName
  errors = errors.concat(_validateServerName(inputs));

  // Port (strict positive integer 1..65535)
  const portStr = String(inputs.listenPort == null ? '' : inputs.listenPort).trim();
  const port = /^\d+$/.test(portStr) ? Number(portStr) : NaN;
  if (!Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    errors.push({ field: 'listenPort', message: '端口范围 1-65535' });
  }

  errors = errors.concat(_validateSslFields(inputs));
  errors = errors.concat(_validateOptionalFields(inputs));

  return errors;
}

module.exports = {
  generateConfig,
  validateInputs,
  CIPHER_PROFILES,
};
