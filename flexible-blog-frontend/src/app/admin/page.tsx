export default function AdminHome() {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Admin dashboard</h1>
      <ul className="menu bg-base-200 rounded-box">
        <li><a href="/admin/posts/new">New post</a></li>
      </ul>
      <p className="opacity-80">This is a placeholder. Functionality will connect to the backend API.</p>
    </div>
  );
}
