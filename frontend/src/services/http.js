// One shared helper for every call to Laravel.
// VITE_API_URL looks like  http://localhost:8000/api

const API = import.meta.env.VITE_API_URL;

export async function request(method, path, body) {
  const token = localStorage.getItem("hospital_token");
  let response;

  try {
    response = await fetch(`${API}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Check that Laravel is running.");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      response.status === 401
        ? "Your session expired. Please sign in again."
        : data.errors
          ? "Please fix the highlighted fields."
          : data.message || "Something went wrong. Please try again.";

    const error = new Error(message);
    error.status = response.status;   // 409 = possible duplicate patient
    error.data = data;                // the whole reply from Laravel
    error.fields = Object.fromEntries(
      Object.entries(data.errors ?? {}).map(([field, messages]) => [field, messages[0]])
    );
    throw error;
  }

  return data;
}

export function withQuery(path, params = {}) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, value]) => value));
  const query = new URLSearchParams(clean).toString();
  return query ? `${path}?${query}` : path;
}
