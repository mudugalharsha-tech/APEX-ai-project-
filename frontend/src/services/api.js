const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? `http://${window.location.hostname}:8000`
    : 'http://localhost:8000');

const DEVICE_ID_KEY = 'aura_device_id';
const DEVICE_SECRET_KEY = 'aura_device_secret';

/**
 * Retrieve or generate per-device credentials stored in localStorage.
 * Required as X-Device-ID and X-Device-Secret headers by the backend.
 */
export function getDeviceHeaders() {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY);
  let deviceSecret = localStorage.getItem(DEVICE_SECRET_KEY);

  if (!deviceId || deviceId.length < 16) {
    deviceId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  }

  if (!deviceSecret || deviceSecret.length < 32) {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    deviceSecret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(DEVICE_SECRET_KEY, deviceSecret);
  }

  return {
    'X-Device-ID': deviceId,
    'X-Device-Secret': deviceSecret,
  };
}

async function parseJsonResponse(res) {
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      res.status >= 500
        ? `Server error (${res.status}). If using Render Free, the backend may be waking up—please try again in 30s.`
        : `Unexpected response (${res.status})`
    );
  }

  if (!res.ok) {
    const err = new Error(data.detail || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return data;
}

export async function checkHealth() {
  const res = await fetch(`${API_BASE}/`);
  return parseJsonResponse(res);
}

export async function fetchModels() {
  const res = await fetch(`${API_BASE}/models`);
  return parseJsonResponse(res);
}

export async function uploadFile(file) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/upload-file`, {
    method: 'POST',
    headers: getDeviceHeaders(),
    body: formData,
  });
  return parseJsonResponse(res);
}

export async function uploadUrl(url) {
  const res = await fetch(`${API_BASE}/upload-url`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getDeviceHeaders(),
    },
    body: JSON.stringify({ url }),
  });
  return parseJsonResponse(res);
}

export async function sendChat({
  question,
  chatHistory,
  apiKey,
  model,
  responseStyle,
}) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getDeviceHeaders(),
    },
    body: JSON.stringify({
      question,
      chat_history: chatHistory,
      api_key: apiKey,
      model,
      response_style: responseStyle,
    }),
  });
  return parseJsonResponse(res);
}

export async function resetKnowledgeBase() {
  const res = await fetch(`${API_BASE}/reset`, {
    method: 'DELETE',
    headers: getDeviceHeaders(),
  });
  return parseJsonResponse(res);
}

export { API_BASE };
