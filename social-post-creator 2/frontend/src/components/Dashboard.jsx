import { useEffect, useState, useMemo } from "react";
import api from "../api/axios.js";
import { PLATFORMS } from "../store/platforms.js";
import { selectFilteredPosts, selectPostsByDate, selectAnalytics } from "../store/selectors.js";
import AnalyticsChart from "./AnalyticsChart.jsx";
import CalendarView from "./CalendarView.jsx";

const Dashboard = () => {
  const [posts, setPosts] = useState([]);
  const [platformFilter, setPlatformFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await api.get("/posts");
      setPosts(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // Memoized selectors — these only recompute when their relevant inputs change,
  // so filtering/grouping large post lists doesn't run on every render.
  const state = { posts, platformFilter, statusFilter, searchTerm };
  const filteredPosts = useMemo(() => selectFilteredPosts(state), [posts, platformFilter, statusFilter, searchTerm]);
  const postsByDate = useMemo(() => selectPostsByDate(state), [posts, platformFilter, statusFilter, searchTerm]);
  const analytics = useMemo(() => selectAnalytics({ posts }), [posts]);

  const handleDelete = async (id) => {
    if (!confirm("Delete this post?")) return;
    await api.delete(`/posts/${id}`);
    fetchPosts();
  };

  const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <h1 className="font-display text-3xl font-800">Dashboard</h1>
        <div className="flex flex-wrap gap-3">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none"
          >
            <option value="all">All platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none"
          >
            <option value="all">All status</option>
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
          </select>
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title..."
            className="bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <AnalyticsChart analytics={analytics} />
        <CalendarView postsByDate={postsByDate} />
        <div className="glass rounded-2xl p-6">
          <h3 className="font-display text-lg font-700 mb-4">Status breakdown</h3>
          <div className="space-y-2 text-sm">
            {["draft", "scheduled", "published"].map((s) => (
              <div key={s} className="flex justify-between">
                <span className="capitalize text-gray-400">{s}</span>
                <span className="font-medium">{analytics.byStatus[s] || 0}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading posts...</p>
      ) : filteredPosts.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-gray-500">
          No posts match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPosts.map((post) => (
            <div key={post._id} className="glass rounded-2xl p-5 tilt-card hover:-translate-y-1 hover:shadow-2xl">
              {post.mediaUrl && (
                <div className="rounded-xl overflow-hidden mb-3 max-h-40">
                  {post.mediaType === "video" ? (
                    <video src={`${API_BASE}${post.mediaUrl}`} className="w-full max-h-40 object-cover" controls />
                  ) : (
                    <img src={`${API_BASE}${post.mediaUrl}`} alt={post.title} className="w-full max-h-40 object-cover" />
                  )}
                </div>
              )}
              <h4 className="font-semibold mb-1 truncate">{post.title}</h4>
              <p className="text-sm text-gray-400 line-clamp-3 mb-3">{post.description}</p>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {post.platforms.map((pid) => {
                  const p = PLATFORMS.find((x) => x.id === pid);
                  return (
                    <span key={pid} className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: `${p.color}22`, color: p.color }}>
                      {p.label}
                    </span>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span className="capitalize">{post.status}</span>
                <button onClick={() => handleDelete(post._id)} className="text-red-400 hover:text-red-300">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
