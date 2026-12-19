// Every call the admin screens make to Laravel.
// VITE_API_URL looks like  http://localhost:8000/api

const API = import.meta.env.VITE_API_URL;

async function request(method, path, body) {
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
    error.status = response.status;
    // { field: "first message" } for Laravel validation errors
    error.fields = Object.fromEntries(
      Object.entries(data.errors ?? {}).map(([field, messages]) => [field, messages[0]])
    );
    throw error;
  }

  return data;
}

function withQuery(path, params = {}) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, value]) => value));
  const query = new URLSearchParams(clean).toString();
  return query ? `${path}?${query}` : path;
}

export const adminApi = {
  me:             ()              => request("GET", "/user"),
  summary:        ()              => request("GET", "/admin/summary"),
  departments:    ()              => request("GET", "/admin/departments"),
  reports:        (range)         => request("GET", withQuery("/admin/reports", { range })),
  staff:          (params)        => request("GET", withQuery("/admin/staff", params)),
  createStaff:    (form)          => request("POST", "/admin/staff", form),
  updateStaff:    (id, form)      => request("PUT", `/admin/staff/${id}`, form),
  deleteStaff:    (id)            => request("DELETE", `/admin/staff/${id}`),
  setStatus:      (id, isActive)  => request("PATCH", `/admin/staff/${id}/status`, { is_active: isActive }),
  updateProfile:  (form)          => request("PUT", "/profile", form),
  changePassword: (form)          => request("PUT", "/profile/password", form),
};
