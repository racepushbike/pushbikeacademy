export function getSafeNextPath(value: string | null | undefined, fallback = "/dashboard") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f]/.test(value)) {
    return fallback;
  }

  try {
    const decodedPath = decodeURIComponent(value.split(/[?#]/, 1)[0]);
    if (!decodedPath.startsWith("/") || decodedPath.startsWith("//") || decodedPath.includes("\\")) {
      return fallback;
    }
  } catch {
    return fallback;
  }

  return value;
}
