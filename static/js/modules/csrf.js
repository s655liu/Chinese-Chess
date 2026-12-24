let _cachedToken = null;

export function getCsrfToken() {
    if (_cachedToken) return _cachedToken;
    const meta = document.querySelector('meta[name="csrf-token"]');
    _cachedToken = meta ? meta.getAttribute('content') || '' : '';
    return _cachedToken;
}

export function setCsrfToken(token) {
    if (!token) return;
    _cachedToken = token;
    const meta = document.querySelector('meta[name="csrf-token"]');
    if (meta) meta.setAttribute('content', token);
}

export function postJson(url, body = undefined, options = {}) {
    const headers = {
        'X-CSRF-Token': getCsrfToken(),
        ...(options.headers || {}),
    };
    const init = {
        method: 'POST',
        headers,
        signal: options.signal,
    };
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(body);
    }
    return fetch(url, init);
}
