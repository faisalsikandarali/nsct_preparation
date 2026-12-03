import { ImageResponse } from 'next/og';

export const dynamic = 'force-dynamic';
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #EA580C 0%, #1C1917 100%)',
          borderRadius: 40,
          position: 'relative',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: 108,
            fontWeight: 800,
            color: '#FFFFFF',
            fontFamily: 'sans-serif',
            lineHeight: 1,
          }}
        >
          N
        </div>
        <div
          style={{
            position: 'absolute',
            top: 22,
            right: 22,
            width: 22,
            height: 22,
            borderRadius: 999,
            background: '#0D9488',
            border: '3px solid #FFFFFF',
          }}
        />
      </div>
    ),
    { ...size }
  );
}
