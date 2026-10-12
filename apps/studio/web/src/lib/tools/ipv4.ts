function ipToNumber(ip: string): number {
  const parts = ip.split(".");
  if (
    parts.length !== 4 ||
    parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255)
  )
    throw new Error("Enter four integer octets between 0 and 255.");
  return parts.reduce((n, part) => n * 256 + Number(part), 0);
}
function formatIP(n: number): string {
  return [24, 16, 8, 0].map((shift) => (n >>> shift) & 255).join(".");
}
/** Converts validated IPv4 input using unsigned 32-bit arithmetic. */
export function convertIP(ip: string) {
  try {
    const decimal = ipToNumber(ip);
    const parts = ip.split(".").map(Number);
    return {
      decimal,
      binary: parts.map((p) => p.toString(2).padStart(8, "0")).join("."),
      hex: parts
        .map((p) => p.toString(16).toUpperCase().padStart(2, "0"))
        .join(":"),
      dottedDecimal: formatIP(decimal),
    };
  } catch {
    return null;
  }
}
/** Computes subnet boundaries, including /0 and point-to-point /31 and /32. */
export function parseCIDR(cidr: string) {
  const [ip, prefix, extra] = cidr.split("/");
  if (
    !ip ||
    !prefix ||
    extra !== undefined ||
    !/^\d{1,2}$/.test(prefix) ||
    Number(prefix) > 32
  )
    return null;
  try {
    const prefixLength = Number(prefix);
    const subnetMask =
      prefixLength === 0 ? 0 : (0xffffffff << (32 - prefixLength)) >>> 0;
    const network = (ipToNumber(ip) & subnetMask) >>> 0;
    const broadcast = (network | ~subnetMask) >>> 0;
    return {
      network: formatIP(network),
      broadcast: formatIP(broadcast),
      subnetMask: formatIP(subnetMask),
      firstHost: formatIP(prefixLength >= 31 ? network : network + 1),
      lastHost: formatIP(prefixLength >= 31 ? broadcast : broadcast - 1),
      hostCount: 2 ** (32 - prefixLength) - (prefixLength >= 31 ? 0 : 2),
      prefixLength,
    };
  } catch {
    return null;
  }
}
/** Finds the smallest containing CIDR; it may include addresses outside the range. */
export function expandRange(startIP: string, endIP: string) {
  try {
    const start = ipToNumber(startIP),
      end = ipToNumber(endIP);
    if (start > end) return null;
    const prefixLength = Math.clz32((start ^ end) >>> 0);
    const mask =
      prefixLength === 0 ? 0 : (0xffffffff << (32 - prefixLength)) >>> 0;
    const network = (start & mask) >>> 0;
    return {
      startIP,
      endIP,
      network: formatIP(network),
      broadcast: formatIP((network | ~mask) >>> 0),
      cidr: `${formatIP(network)}/${prefixLength}`,
      hostCount: end - start + 1,
    };
  } catch {
    return null;
  }
}
