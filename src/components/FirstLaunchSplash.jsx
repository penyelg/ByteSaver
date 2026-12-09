import React, { useEffect, useRef, useState } from 'react';
import './FirstLaunchSplash.css';

export default function FirstLaunchSplash({ onComplete }) {
  const animationHost = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let animation;
    let mounted = true;
    const finish = () => { if (mounted) onComplete(); };

    Promise.all([
      import('lottie-web'),
      fetch('/animations/bytesaver-splash.json', { signal: controller.signal }).then((response) => {
        if (!response.ok) throw new Error(`Splash animation request failed: ${response.status}`);
        return response.json();
      }),
    ]).then(([lottieModule, animationData]) => {
      if (!mounted || !animationHost.current) return;
      const lottie = lottieModule.default || lottieModule;
      animation = lottie.loadAnimation({
        container: animationHost.current,
        renderer: 'svg',
        animationData,
        assetsPath: '/i/',
        loop: false,
        autoplay: true,
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
      });
      animation.addEventListener('complete', finish);
      animation.addEventListener('data_failed', () => {
        if (mounted) setFailed(true);
        finish();
      });
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        animation.goToAndStop(Math.max(0, animationData.op - 1), true);
        window.setTimeout(finish, 700);
      }
    }).catch((error) => {
      if (mounted && error.name !== 'AbortError') {
        setFailed(true);
        finish();
      }
    });

    return () => {
      mounted = false;
      controller.abort();
      animation?.destroy();
    };
  }, [onComplete]);

  return (
    <main className="first-launch-splash" aria-label="ByteSaver">
      <div className="first-launch-splash__stage" aria-hidden="true">
        <div className="first-launch-splash__animation" ref={animationHost} />
        {failed && <img className="first-launch-splash__fallback" src="/icons/bytesaver-192.png" alt="" />}
      </div>
    </main>
  );
}
