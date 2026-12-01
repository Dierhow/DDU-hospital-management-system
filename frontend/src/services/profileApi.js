import { request } from "./http";

// "My profile" calls. They work for every signed-in role.
export const profileApi = {
  updateProfile:  (form) => request("PUT", "/profile", form),
  changePassword: (form) => request("PUT", "/profile/password", form),
};
