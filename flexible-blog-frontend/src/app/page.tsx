import Link from 'next/link';

type Post = {
  id: string;
  title: string;
  slug: string;
  summary?: string;
  author: { handle: string; name: string };
  publishedAt?: string;
};

async function getPosts(): Promise<Post[]> {
  // Placeholder: will call backend API when available
  return [
    {
      id: '1',
      title: 'Welcome to Flexible Blog',
      slug: 'welcome-to-flexible-blog',
      summary: 'This is the default starter post.',
      author: { handle: 'admin', name: 'Admin' },
      publishedAt: new Date().toISOString(),
    },
  ];
}

export default async function HomePage() {
  const posts = await getPosts();
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Latest posts</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {posts.map((p) => (
          <article key={p.id} className="card bg-base-200">
            <div className="card-body">
              <h2 className="card-title">
                <Link href={`/posts/${p.slug}`}>{p.title}</Link>
              </h2>
              {p.summary && <p className="opacity-80">{p.summary}</p>}
              <div className="text-sm opacity-70">
                By{' '}
                <Link className="link" href={`/authors/${p.author.handle}`}>
                  {p.author.name}
                </Link>
                {p.publishedAt ? ` · ${new Date(p.publishedAt).toLocaleDateString()}` : null}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
