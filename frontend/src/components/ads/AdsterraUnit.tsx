'use client';

import React, { useEffect, useRef } from 'react';

export function AdsterraIframeBanner({
  adKey,
  width,
  height,
  scriptSrc,
  title,
}: {
  adKey: string;
  width: number;
  height: number;
  scriptSrc: string;
  title: string;
}) {
  const srcDoc = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      html, body { margin: 0; padding: 0; overflow: hidden; background: transparent; display: flex; align-items: center; justify-content: center; }
    </style>
  </head>
  <body>
    <script>
      atOptions = {
        'key': '${adKey}',
        'format': 'iframe',
        'height': ${height},
        'width': ${width},
        'params': {}
      };
    </script>
    <script data-cfasync="false" src="${scriptSrc}"></script>
  </body>
</html>`;

  return (
    <div className="flex justify-center overflow-hidden">
      <iframe
        title={title}
        srcDoc={srcDoc}
        width={width}
        height={height}
        scrolling="no"
        frameBorder={0}
        className="max-w-full border-0"
        style={{ width, height }}
      />
    </div>
  );
}

export function AdsterraNativeBanner() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = '';

    const container = document.createElement('div');
    container.id = 'container-e03b6d34fd5901cd96a6084a5216cc06';
    host.appendChild(container);

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('fetchpriority', 'high');
    script.setAttribute('data-cfasync', 'false');
    script.src = 'https://bauval.org/21/e03b6d34fd5901cd96a6084a5216cc06';
    host.appendChild(script);

    return () => {
      host.innerHTML = '';
    };
  }, []);

  return <div ref={hostRef} className="w-full overflow-hidden" />;
}
