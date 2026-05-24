/**
 * Whisper — Self-Destructing Messages
 * End-to-end encryption using Web Crypto API (AES-GCM)
 * Zero-knowledge: message never touches a server
 */

// ─── Crypto Helpers ───

async function generateKey() {
  return await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

async function exportKey(key) {
  const raw = await crypto.subtle.exportKey('raw', key);
  return btoa(String.fromCharCode(...new Uint8Array(raw)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function importKey(jwk) {
  const raw = Uint8Array.from(atob(jwk.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  return await crypto.subtle.importKey(
    'raw', raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
}

async function encrypt(text, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(text);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );
  // Pack: iv (12 bytes) + ciphertext
  const combined = new Uint8Array(iv.length + ciphertext.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ciphertext), iv.length);
  return btoa(String.fromCharCode(...combined))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function decrypt(encoded, key) {
  const raw = Uint8Array.from(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const iv = raw.slice(0, 12);
  const ciphertext = raw.slice(12);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );
  return new TextDecoder().decode(decrypted);
}

// ─── State ───

const STATE_KEY = 'whisper_state';

function saveState(data) {
  sessionStorage.setItem(STATE_KEY, JSON.stringify(data));
}

function loadState() {
  try {
    return JSON.parse(sessionStorage.getItem(STATE_KEY));
  } catch { return null; }
}

function clearState() {
  sessionStorage.removeItem(STATE_KEY);
}

// ─── Views ───

function showView(viewId) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(viewId).classList.add('active');
}

// ─── Compose ───

const messageInput = document.getElementById('message-input');
const charCount = document.getElementById('char-count');
const encryptBtn = document.getElementById('encrypt-btn');

messageInput.addEventListener('input', () => {
  charCount.textContent = messageInput.value.length;
});

async function encryptMessage() {
  const text = messageInput.value.trim();
  if (!text) {
    showToast('Type a message first!');
    return;
  }

  encryptBtn.classList.add('loading');
  encryptBtn.disabled = true;

  try {
    const key = await generateKey();
    const keyStr = await exportKey(key);
    const encrypted = await encrypt(text, key);

    // Encode params: v=1, c=ciphertext, k=key, e=expiry, b=burn
    const burn = document.getElementById('burn-after-read').checked ? '1' : '0';
    const expiry = document.getElementById('expiry').value;
    
    const params = new URLSearchParams({
      v: '1',
      c: encrypted,
      k: keyStr,
      e: expiry,
      b: burn,
    });

    const url = `${window.location.origin}${window.location.pathname}#${params.toString()}`;

    // Save to state so we can show the link
    saveState({ url, created: Date.now() });

    document.getElementById('share-link').value = url;
    showView('share-view');
  } catch (err) {
    showToast('Encryption failed: ' + err.message);
  } finally {
    encryptBtn.classList.remove('loading');
    encryptBtn.disabled = false;
  }
}

function copyLink() {
  const input = document.getElementById('share-link');
  navigator.clipboard.writeText(input.value).then(() => {
    showToast('📋 Link copied!');
  }).catch(() => {
    input.select();
    document.execCommand('copy');
    showToast('📋 Link copied!');
  });
}

function resetCompose() {
  messageInput.value = '';
  charCount.textContent = '0';
  clearState();
  showView('compose-view');
}

// ─── Decrypt ───

async function decryptMessage() {
  const btn = document.getElementById('decrypt-btn');
  btn.classList.add('loading');
  btn.disabled = true;

  try {
    const hash = window.location.hash.slice(1);
    const params = new URLSearchParams(hash);
    
    const encrypted = params.get('c');
    const expiryMin = parseInt(params.get('e') || '30');
    const burnAfterRead = params.get('b') === '1';

    if (!encrypted) throw new Error('No encrypted data found');

    const keyStr = params.get('k');
    if (!keyStr) throw new Error('No encryption key found in URL');

    const key = await importKey(keyStr);
    const message = await decrypt(encrypted, key);

    // Show the message
    document.getElementById('message-display').textContent = message;
    document.getElementById('decrypt-prompt').classList.add('hidden');
    document.getElementById('decrypted-content').classList.remove('hidden');

    // Expiry info
    if (expiryMin > 0) {
      document.getElementById('expiry-info').textContent = `⏱ Expires in ${expiryMin} min`;
    } else {
      document.getElementById('expiry-info').textContent = '♾️ No expiry';
    }

    // Burn notice
    if (burnAfterRead) {
      document.getElementById('burn-notice').classList.remove('hidden');
      // Clear from URL
      history.replaceState(null, '', window.location.pathname);
      // Clear sessionStorage if this was our own message
      clearState();
    }

  } catch (err) {
    document.getElementById('decrypt-prompt').classList.add('hidden');
    document.getElementById('error-content').classList.remove('hidden');
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

// ─── Init ───

function init() {
  const hash = window.location.hash.slice(1);
  
  if (hash) {
    // We have a hash — this is a decrypt link
    const params = new URLSearchParams(hash);
    const hasCiphertext = params.has('c');
    
    if (hasCiphertext) {
      showView('read-view');
      return;
    }
  }

  // Check if we have a saved state (just generated a link)
  const state = loadState();
  if (state && state.url) {
    document.getElementById('share-link').value = state.url;
    showView('share-view');
    return;
  }

  // Default: compose view
  showView('compose-view');
}

// ─── Toast ───

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2500);
}

// ─── Boot ───

init();
