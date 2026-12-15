"use client";
export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <main className="max-w-md mx-auto p-8">
      <h2>Dashboard unavailable</h2>
      <p className="my-5">
        We couldn’t load the store data. Check the database connection and try
        again.
      </p>
      <button className="action" onClick={reset}>
        Retry
      </button>
    </main>
  );
}
