import Link from 'next/link';

/** The Dev Labs mark: code brackets around a component cube. Colors follow the theme tokens. */
export function LogoMark({ size = 24 }: { size?: number }) {
  return <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
    <rect x="1" y="1" width="30" height="30" rx="7" fill="var(--dl-color-surface)" stroke="var(--dl-color-ink)" strokeWidth="2" />
    <path d="M10.5 9.5 5.75 16l4.75 6.5M21.5 9.5l4.75 6.5-4.75 6.5" stroke="var(--dl-color-ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M16 10.75 20.5 13.25 16 15.75 11.5 13.25Z" fill="var(--dl-color-logo-top)" />
    <path d="M11.5 13.25 16 15.75v5.5l-4.5-2.5Z" fill="var(--dl-color-logo-left)" />
    <path d="M20.5 13.25 16 15.75v5.5l4.5-2.5Z" fill="var(--dl-color-logo-right)" />
    <path d="M16 15.75v5.5" stroke="var(--dl-color-surface)" strokeOpacity=".35" strokeWidth=".6" />
  </svg>;
}

/** The logo. Inside the app it leads to the dashboard; on public pages, to the landing page. */
export function BrandLink({ href = '/' }: { href?: string }) {
  return <Link className="brand" href={href} aria-label={href === '/' ? 'Dev Labs home' : 'Dev Labs dashboard'}>
    <LogoMark />
    <span>Dev Labs</span>
  </Link>;
}
