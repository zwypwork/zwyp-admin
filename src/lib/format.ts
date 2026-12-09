import type { Place } from "./data";

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const dateTimeFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});
const rupeeFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export const formatDate = (value: Date | null) => (value ? dateFormat.format(value) : "—");
export const formatDateTime = (value: Date | null) => (value ? dateTimeFormat.format(value) : "—");
export const rupees = (value: number | null | undefined) => (value == null ? "—" : rupeeFormat.format(value));
export const count = (value: number) => value.toLocaleString("en-IN");

export function ago(value: Date | null, now = Date.now()) {
  if (!value) return "—";
  const minutes = Math.round((now - value.getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function placeName(place: Place) {
  if (!place) return "—";
  return [place.areaName, place.cityName].filter(Boolean).join(", ") || "—";
}

export const LISTING_TYPE: Record<string, string> = { swap: "Swap", sell: "Sale", both: "Swap or buy" };
export const CONDITION: Record<string, string> = { new: "New", like_new: "Like new", good: "Good", fair: "Fair" };
export const PROVIDER: Record<string, string> = { password: "Email", "google.com": "Google", "apple.com": "Apple" };
