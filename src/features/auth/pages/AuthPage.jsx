import React, { lazy, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import AuthModeSwitch from "../components/AuthModeSwitch";
import BrandPanel from "../../../components/brand/BrandPanel";
import BrandLogo from "../../../components/theme/BrandLogo";
import '../styles/AuthPage.css';
const PixelSnow = lazy(() => import('../../../components/visuals/PixelSnow'));

export default function AuthPage() {
  const [params] = useSearchParams();
  const mode = params.get("mode") === "register" ? "register" : "login";
  const [showBackdrop, setShowBackdrop] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const mobile = window.matchMedia('(max-width: 800px)');
    const update = () => { setShowBackdrop(motion.matches); setIsMobile(mobile.matches); };
    update();
    motion.addEventListener('change', update);
    mobile.addEventListener('change', update);
    return () => { motion.removeEventListener('change', update); mobile.removeEventListener('change', update); };
  }, []);

  return (
    <main className="auth-shell" id="main-content" tabIndex={-1}>
      <a className="shop-skip-link" href="#auth-form">Skip to sign-in form</a>
      {showBackdrop && <Suspense fallback={null}><div className="pixel-snow-layer">
        <PixelSnow
          color="#00d736"
          flakeSize={isMobile ? 0.022 : 0.014}
          minFlakeSize={isMobile ? 2.75 : 1.25}
          pixelResolution={isMobile ? 400 : 500}
          speed={1.9}
          density={isMobile ? 0.16 : 0.3}
          direction={100}
          brightness={1}
          depthFade={8.5}
          farPlane={15}
        />
      </div></Suspense>}
      <div className="auth-layout">
        <BrandPanel />
        <section
          className={`form-panel form-panel--${mode}`}
          id="auth-form"
          tabIndex={-1}
          aria-label={mode === "login" ? "Sign in" : "Create an account"}
        >
          <div className="auth-mobile-brand" aria-hidden="true"><BrandLogo alt="" /></div>
          <div className="form-wrap">
            <div className="form-heading">
              <h1>{mode === "login" ? "Welcome back." : "Create your account."}</h1>
              <p>
                {mode === "login"
                  ? "Sign in to browse listings and manage your account."
                  : "Buy and sell pre-owned hardware on ByteSaver."}
              </p>
            </div>
            <AuthModeSwitch mode={mode} />
            <AuthForm mode={mode} />
          </div>
        </section>
      </div>
    </main>
  );
}
