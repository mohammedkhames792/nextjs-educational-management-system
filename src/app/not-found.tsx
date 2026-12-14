import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-bg px-4 text-center">
      <div>
        <p className="text-5xl font-semibold text-primary">404</p>
        <h1 className="mt-3 text-xl font-semibold">Page not found</h1>
        <p className="mt-1 text-sm text-muted">The page you are looking for doesn&apos;t exist.</p>
        <Link href="/dashboard" className="mt-5 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white">
          Back to overview
        </Link>
      </div>
    </div>
  );
}

