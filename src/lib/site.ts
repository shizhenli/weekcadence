import siteConfig from '../config/site.config.json';

export const site = siteConfig;

const rawBase = (siteConfig.basePath || '').trim();
export const basePath = rawBase === '' || rawBase === '/'
  ? ''
  : `/${rawBase.replace(/^\/+|\/+$/g, '')}`;

/**
 * Adds the configured base path to a root-relative site URL while leaving
 * external links, mail links and in-page anchors untouched.
 */
export function withBase(path = '/'): string {
  if (!path) return `${basePath}/`;
  if (/^(https?:|mailto:|tel:|data:|#)/i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${basePath}${normalized}` || '/';
}

export function absoluteUrl(path = '/'): string {
  return new URL(withBase(path), siteConfig.siteUrl).href;
}

export function stripBase(pathname: string): string {
  if (!basePath) return pathname || '/';
  if (pathname === basePath) return '/';
  if (pathname.startsWith(`${basePath}/`)) {
    return pathname.slice(basePath.length) || '/';
  }
  return pathname || '/';
}

export function formatUsd(value: number, digits = 2): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number.isFinite(value) ? value : 0);
}
