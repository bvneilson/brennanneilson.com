import { ImageResponse } from 'next/og';

// The icon.svg mark at home-screen size. Square and opaque: iOS rounds the corners itself.
export const dynamic = 'force-static';
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#15171a' }}>
        <svg width="180" height="180" viewBox="0 0 32 32">
          <path
            d="M9 16.5 14 21.5 23.5 11"
            fill="none"
            stroke="#48cf86"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    size,
  );
}
