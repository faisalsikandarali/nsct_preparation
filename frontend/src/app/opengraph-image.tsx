import { ImageResponse } from 'next/og';

export const dynamic = 'force-dynamic';
export const alt = 'NSCT Preparation | National Skill Competency Test 2027';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#FAF6F0',
          padding: 48,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, #1C1917 0%, #292524 65%, #431407 100%)',
            borderRadius: 32,
            padding: '56px 64px',
            color: '#FAF6F0',
            fontFamily: 'sans-serif',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 20,
                background: 'linear-gradient(135deg, #EA580C 0%, #1C1917 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 42,
                fontWeight: 800,
                color: '#FFFFFF',
                position: 'relative',
              }}
            >
              N
              <div
                style={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  width: 14,
                  height: 14,
                  borderRadius: 999,
                  background: '#0D9488',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                padding: '10px 22px',
                borderRadius: 999,
                background: 'rgba(234, 88, 12, 0.22)',
                border: '1px solid rgba(253, 186, 116, 0.35)',
                color: '#FDBA74',
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              HEC NSCT PREPARATION PAKISTAN
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                fontSize: 72,
                fontWeight: 800,
                letterSpacing: -2,
                color: '#FAF6F0',
                lineHeight: 1.05,
              }}
            >
              nsctpreparation
            </div>
            <div
              style={{
                fontSize: 32,
                fontWeight: 600,
                color: '#5EEAD4',
                lineHeight: 1.25,
              }}
            >
              1,000+ Subject-Wise MCQs, Weighted Mocks &amp; 149 Official Topics
            </div>
            <div
              style={{
                fontSize: 22,
                color: '#D6D3D1',
                lineHeight: 1.4,
              }}
            >
              Complete HEC National Skill Competency Test prep for BS CS, SE, IT, AI &amp; DS students.
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTop: '1px solid rgba(255,255,255,0.12)',
              paddingTop: 22,
              fontSize: 20,
              color: '#A8A29E',
            }}
          >
            <div>nsctpreparation.com</div>
            <div style={{ color: '#FDBA74', fontWeight: 700 }}>
              10 Core Areas • 100-MCQ Timed Mocks • Top 10 Rankings
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
