import { ImageResponse } from 'next/og';

export const dynamic = 'force-dynamic';
export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

export default function Icon() {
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
          borderRadius: 120,
          position: 'relative',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: 300,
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
            top: 64,
            right: 64,
            width: 56,
            height: 56,
            borderRadius: 999,
            background: '#0D9488',
            border: '6px solid #FFFFFF',
          }}
        />
      </div>
    ),
    { ...size }
  );
}
