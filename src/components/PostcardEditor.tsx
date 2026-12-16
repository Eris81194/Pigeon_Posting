import { useState } from "react";
import { Link } from "react-router-dom";

import { img } from "../siteImage";

const MAX_TEXT = 2500; // POSTCARD.Text VARCHAR(2500)
const POSTCARD_IMAGE = "postcard-editor.png"; // slot in Admin → Site images

export default function PostcardEditor() {
  const [text, setText] = useState("");
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <main className="editor">
      <div className="postcard">
        {/* Postcard image from the site-images bucket (set in Admin → Site images) */}
        <div className="postcard-image">
          {!imgFailed ? (
            <img src={img(POSTCARD_IMAGE)} alt="Postcard" onError={() => setImgFailed(true)} />
          ) : (
            <span>Postcard image (not uploaded yet)</span>
          )}
        </div>

        {/* Stamp placeholder (STAMP), top-right corner */}
        <div className="postcard-stamp" aria-label="Stamp placeholder">
          <span>Stamp</span>
        </div>

        {/* Message typed directly onto the postcard */}
        <textarea
          className="postcard-text"
          value={text}
          maxLength={MAX_TEXT}
          placeholder="Write your message here…"
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      <p className="editor-count">
        {text.length} / {MAX_TEXT}
      </p>
    </main>
  );
}
