import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../home.css";

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;

// 第三張暫時重複 IMG_6259，等找到新圖再換
const backgrounds = ["IMG_6259.webp", "IMG_6262.webp", "IMG_6259.webp"];

export default function Home() {
  const [now, setNow] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow((n) => (n + 1) % backgrounds.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="home">
      {/* 後層：風景 */}
      {backgrounds.map((file, i) => (
        <div
          key={i}
          className={i === now ? "bg active" : "bg"}
          style={{ backgroundImage: `url('${img(file)}')` }}
        />
      ))}

      {/* 前層：明信片 */}
      <div className="card">
        <img src={img("IMG_6266.PNG")} alt="寄一片家鄉的風景、給相隔萬里的你" />
        <Link className="send" to="/auth" aria-label="send" />
      </div>
    </div>
  );
}
