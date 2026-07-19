// Simple day-grouped list acting as a lightweight "calendar" view of posts
const CalendarView = ({ postsByDate }) => {
  const dates = Object.keys(postsByDate).sort((a, b) => new Date(b) - new Date(a));

  if (dates.length === 0) {
    return (
      <div className="glass rounded-2xl p-6 text-center text-gray-500 text-sm">
        No posts yet — create one to see it show up here.
      </div>
    );
  }

  return (
    <div className="glass rounded-2xl p-6 max-h-96 overflow-y-auto scrollbar-thin">
      <h3 className="font-display text-lg font-700 mb-4">Post calendar</h3>
      <div className="space-y-4">
        {dates.map((date) => (
          <div key={date}>
            <p className="text-xs uppercase tracking-wide text-accentTo mb-2">
              {new Date(date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
            </p>
            <ul className="space-y-1">
              {postsByDate[date].map((post) => (
                <li key={post._id} className="text-sm text-gray-300 pl-3 border-l-2 border-white/10">
                  {post.title}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CalendarView;
