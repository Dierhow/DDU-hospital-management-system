// "Abraham Deng" -> "AD"
const DATE_FORMAT = {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
};

export const CURRENT_DATE_LABEL = new Intl.DateTimeFormat("en", DATE_FORMAT).format(new Date());
export const TODAY_ISO = new Date().toISOString().slice(0, 10);

export function initials(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("");
}
