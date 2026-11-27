function normalizeValue(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeValue);
  }
  if (!value || typeof value !== 'object') {
    return value;
  }

  const normalized = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    if (key !== '_id' && key !== '__v') {
      normalized[key] = normalizeValue(nestedValue);
    }
  }
  if (value._id) {
    normalized.id = String(value._id);
  }
  return normalized;
}

export async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      credentials: 'include',
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Could not connect to the backend');
  }

  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const error = new Error(
      payload?.error ||
        (contentType.includes('application/json')
          ? 'Request failed'
          : 'Could not connect to the backend'),
    );
    error.status = response.status;
    throw error;
  }
  if (response.status === 204) {
    return null;
  }
  if (payload === null) {
    throw new Error('The server returned an unexpected response');
  }
  return normalizeValue(payload);
}
