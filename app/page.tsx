export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-amber-700">Virtual Staging</p>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
        Stage empty rooms. Keep the architecture.
      </h1>
      <p className="max-w-xl text-lg leading-8 text-stone-600">
        The local Docker stack is running. This is the Phase 0 skeleton; the product surfaces arrive in
        later tickets.
      </p>
      <div className="flex flex-wrap gap-3 text-sm">
        <a className="rounded-full bg-stone-900 px-4 py-2 font-medium text-white" href="/api/health">
          Health check
        </a>
        <span className="rounded-full border border-stone-300 px-4 py-2 text-stone-600">
          App: localhost:3000
        </span>
        <span className="rounded-full border border-stone-300 px-4 py-2 text-stone-600">
          Mailpit: localhost:8025
        </span>
      </div>
    </main>
  );
}
