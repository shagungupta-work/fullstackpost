import { useState, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import PlatformSelect from "./PlatformSelect.jsx";
import { strictestLimit, getPlatform } from "../store/platforms.js";
import api from "../api/axios.js";

const MAX_IMAGE_MB = 1;
const MAX_VIDEO_MB = 12;

const PostForm = () => {
  const navigate = useNavigate();
  const cardRef = useRef(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [platforms, setPlatforms] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [mediaError, setMediaError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const limit = useMemo(() => strictestLimit(platforms), [platforms]);
  const charsLeft = limit === Infinity ? null : limit - description.length;
  const overLimit = charsLeft !== null && charsLeft < 0;

  // 3D tilt effect on mouse move — subtle, disabled on touch
  const handleTilt = (e) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateX = ((y - rect.height / 2) / rect.height) * -6;
    const rotateY = ((x - rect.width / 2) / rect.width) * 6;
    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.01)`;
  };
  const resetTilt = () => {
    if (cardRef.current) cardRef.current.style.transform = "perspective(1000px) rotateX(0) rotateY(0) scale(1)";
  };

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    setMediaError("");
    if (!f) {
      setFile(null);
      setPreview(null);
      return;
    }
    const isVideo = f.type.startsWith("video");
    const maxBytes = (isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB) * 1024 * 1024;
    if (f.size > maxBytes) {
      setMediaError(
        `${isVideo ? "Video" : "Image"} exceeds ${isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB}MB limit`
      );
      setFile(null);
      setPreview(null);
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    setSuccess("");

    if (!title.trim() || !description.trim() || platforms.length === 0) {
      setSubmitError("Title, description and at least one platform are required");
      return;
    }
    if (overLimit) {
      setSubmitError(`Description exceeds the ${limit}-character limit for selected platform(s)`);
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    platforms.forEach((p) => formData.append("platforms", p));
    if (file) formData.append("media", file);

    try {
      setLoading(true);
      await api.post("/posts", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSuccess("Post created successfully!");
      setTimeout(() => navigate("/dashboard"), 900);
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl font-800 mb-2">Compose a post</h1>
      <p className="text-gray-400 mb-8">
        Write once, adapt automatically to every platform's rules.
      </p>

      <form
        ref={cardRef}
        onMouseMove={handleTilt}
        onMouseLeave={resetTilt}
        onSubmit={handleSubmit}
        className="glass tilt-card rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl"
      >
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Title of post</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Launching our new feature 🚀"
            className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-accentTo transition"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Image / Video <span className="text-gray-500">(optional — image max 1MB, video max 12MB)</span>
          </label>
          <input
            type="file"
            accept="image/*,video/*"
            onChange={handleFileChange}
            className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-accentFrom/20 file:text-accentTo hover:file:bg-accentFrom/30"
          />
          {mediaError && <p className="text-red-400 text-xs mt-2">{mediaError}</p>}
          {preview && (
            <div className="mt-3 rounded-xl overflow-hidden border border-white/10 max-h-52">
              {file.type.startsWith("video") ? (
                <video src={preview} controls className="w-full max-h-52 object-cover" />
              ) : (
                <img src={preview} alt="preview" className="w-full max-h-52 object-cover" />
              )}
            </div>
          )}
        </div>

        <PlatformSelect selected={platforms} onChange={setPlatforms} />

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-300">Description</label>
            {charsLeft !== null && (
              <span className={`text-xs font-medium ${overLimit ? "text-red-400" : charsLeft < 30 ? "text-yellow-400" : "text-gray-500"}`}>
                {charsLeft} chars left
              </span>
            )}
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            placeholder="Write your post copy here..."
            className={`w-full bg-black/30 border rounded-xl px-4 py-3 outline-none transition resize-none ${
              overLimit ? "border-red-500" : "border-white/10 focus:border-accentTo"
            }`}
          />
          {platforms.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {platforms.map((id) => {
                const p = getPlatform(id);
                return (
                  <span key={id} className="text-[11px] px-2 py-1 rounded-full" style={{ background: `${p.color}22`, color: p.color }}>
                    {p.label}: {p.charLimit} chars · {p.hashtagNote}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {submitError && <p className="text-red-400 text-sm">{submitError}</p>}
        {success && <p className="text-green-400 text-sm">{success}</p>}

        <button
          type="submit"
          disabled={loading}
          className="gradient-btn w-full py-3 rounded-xl font-semibold disabled:opacity-50"
        >
          {loading ? "Publishing..." : "Create Post"}
        </button>
      </form>
    </div>
  );
};

export default PostForm;
