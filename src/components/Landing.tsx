import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "@fontsource/eb-garamond";
import "./landing.css";

import { img as siteImage } from "../siteImage";

// 圖片都放在 Supabase 的 site-images bucket，由後台 Site images 分頁上傳
const forest = siteImage("landing-forest.jpg");
const envelopeFront = siteImage("landing-envelope-front.png");
const waxSeal = siteImage("landing-wax-seal.png");
const postcard = siteImage("landing-postcard.png");
const stamp = siteImage("landing-stamp.png");

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

type TrimMode = "card" | "seal" | "stamp";

/**
 * 自動處理圖片：
 * - card / seal：把近白色的背景變透明，再裁掉四周空白
 * - stamp：只裁掉四周空白（郵票本身有白色，不去背）
 * 所以你不用自己去背或裁切圖片。
 */
function useTrimmedImage(src: string, mode: TrimMode) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    const img = new Image();

    img.onload = () => {
      if (cancelled) return;
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) {
        setUrl(src);
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, w, h);
      const px = imageData.data;
      const removeWhite = mode !== "stamp";

      let minX = w;
      let minY = h;
      let maxX = -1;
      let maxY = -1;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          let a = px[i + 3];
          if (a < 16) continue;
          const m = Math.min(px[i], px[i + 1], px[i + 2]);
          if (removeWhite) {
            // 250 以下完全保留，254 以上完全透明
            a = a * clamp((254 - m) / 4);
            px[i + 3] = a;
          }
          const isContent = removeWhite ? a > 16 : m < 246;
          if (isContent) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX < 0) {
        setUrl(src);
        return;
      }

      ctx.putImageData(imageData, 0, 0);
      const cw = maxX - minX + 1;
      const ch = maxY - minY + 1;
      const out = document.createElement("canvas");
      out.width = cw;
      out.height = ch;
      out.getContext("2d")!.drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);
      out.toBlob((blob) => {
        if (cancelled) return;
        if (!blob) {
          setUrl(src);
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      }, "image/png");
    };
    img.onerror = () => setUrl(src);
    img.crossOrigin = "anonymous"; // 跨網域圖片要這樣 canvas 才能讀取像素
    img.src = src;

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src, mode]);

  return url;
}

export default function Landing() {
  const navigate = useNavigate();

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const envRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const cardImgRef = useRef<HTMLImageElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const updateRef = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);

  const cardUrl = useTrimmedImage(postcard, "card");
  const sealUrl = useTrimmedImage(waxSeal, "seal");
  const stampUrl = useTrimmedImage(stamp, "stamp");

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const section = sectionRef.current;
      const stage = stageRef.current;
      const bg = bgRef.current;
      const env = envRef.current;
      const card = cardRef.current;
      const cardImg = cardImgRef.current;
      const hint = hintRef.current;
      if (!section || !stage || !bg || !env || !card || !hint) return;

      const vw = stage.offsetWidth;
      const vh = stage.offsetHeight;
      const range = section.offsetHeight - vh;
      const p =
        range > 0 ? clamp(-section.getBoundingClientRect().top / range) : 0;

      // 階段 1 (0 ~ 0.5)：明信片從信封滑出
      // 階段 2 (0.5 ~ 0.95)：明信片移到畫面中央並放大，信封淡出
      const a = easeInOut(clamp(p / 0.5));
      const b = easeInOut(clamp((p - 0.5) / 0.45));

      stage.style.setProperty("--env-o", String(1 - clamp(b * 1.6)));
      stage.style.setProperty("--env-y", `${b * vh * 0.25}px`);
      stage.style.setProperty("--dim", String(0.45 * b));
      bg.style.transform = `scale(${1 + 0.06 * p})`;
      hint.style.opacity = String(1 - clamp(p / 0.1));
      setReady(b > 0.9);

      if (!cardImg || !cardImg.naturalWidth) return; // 圖片還沒處理好，onLoad 會再呼叫

      const E = env.offsetWidth; // 信封外框是正方形，邊長 = E
      const boxTop = env.offsetTop;
      const baseW = E * 0.62;
      const baseH = baseW * (cardImg.naturalHeight / cardImg.naturalWidth);

      const top0 = boxTop + 0.95 * E - baseH; // 藏在信封裡
      const top1 = boxTop + 0.42 * E - baseH; // 完全滑出信封上緣
      const topNow = top0 + (top1 - top0) * a;
      const cy1 = top1 + baseH / 2;
      const cy = topNow + baseH / 2 + (vh / 2 - cy1) * b;

      const maxScale = Math.max(
        1,
        Math.min((vw * 0.9) / baseW, (vh * 0.8) / baseH, 2.4)
      );
      const scale = 1 + (maxScale - 1) * b;

      // 用「改寬度」而不是 scale()，放大後圖片才會維持清晰
      const w = baseW * scale;
      const h = baseH * scale;
      card.style.width = `${w}px`;
      card.style.transform = `translate3d(-50%, ${cy - h / 2}px, 0)`;
      card.style.zIndex = p > 0.5 ? "5" : "2";
    };

    const request = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    updateRef.current = update;
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const onImgLoad = () => updateRef.current();

  return (
    <section ref={sectionRef} className="landing" aria-label="Pigeon Posting">
      <div ref={stageRef} className="landing-stage">
        <div
          ref={bgRef}
          className="landing-bg"
          style={{ backgroundImage: `url(${forest})` }}
        />
        <div className="landing-dim" />

        {/* 信封：後層 -> (明信片在中間) -> 前層 -> 封蠟 */}
        <div ref={envRef} className="landing-envelope">
          <div className="landing-env-back">
            <div className="landing-env-flap" />
            <div className="landing-env-body" />
          </div>
          <img
            className="landing-env-front"
            src={envelopeFront}
            alt=""
            draggable={false}
            onLoad={onImgLoad}
          />
          {sealUrl && (
            <img
              className="landing-seal"
              src={sealUrl}
              alt=""
              draggable={false}
            />
          )}
        </div>

        {/* 明信片 */}
        <div ref={cardRef} className="landing-card">
          {cardUrl && (
            <img
              ref={cardImgRef}
              className="landing-card-img"
              src={cardUrl}
              alt="寄一片家鄉的風景，給相隔萬里的你。"
              draggable={false}
              onLoad={onImgLoad}
            />
          )}
          {stampUrl && (
            <img
              className="landing-stamp"
              src={stampUrl}
              alt=""
              draggable={false}
            />
          )}
          <button
            type="button"
            className="landing-send"
            aria-label="Send"
            disabled={!ready}
            tabIndex={ready ? 0 : -1}
            onClick={() => navigate("/auth")}
          />
        </div>

        <div ref={hintRef} className="landing-hint">
          Scroll down
        </div>
      </div>
    </section>
  );
}
