interface Params {
  params: { handle: string };
}

export default async function AuthorPage({ params }: Params) {
  const { handle } = params;
  // Placeholder content; will fetch from backend
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Author: {handle}</h1>
      <p className="opacity-80">Bio and posts will appear here.</p>
    </div>
  );
}
