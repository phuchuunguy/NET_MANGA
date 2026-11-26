export default function Loading() {
  return (
    <main className="min-h-screen p-6 animate-pulse">
      <div className="h-5 w-1/3 rounded bg-gray-200" />
      <div className="mx-auto mt-8 flex max-w-3xl flex-col items-center gap-4 rounded-lg bg-gray-100 p-4">
        <div className="h-8 w-2/3 rounded bg-gray-200" />
        <div className="h-10 w-full rounded bg-gray-200" />
        <div className="h-[60vh] w-full rounded bg-gray-200" />
      </div>
    </main>
  );
}
