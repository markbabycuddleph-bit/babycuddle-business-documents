import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-[#F7F4F0] text-[#2C3E50]">
      <header className="flex items-center justify-between border-b border-[#E8E2DC] bg-white px-6 py-5 sm:px-12">
        <div>
          <p className="text-lg font-bold tracking-wide">
            BABYCUDDLEPH™
          </p>
          <p className="text-xs tracking-widest text-[#64748B]">
            BUSINESS DOCUMENTS
          </p>
        </div>

        <Link
          href="/login"
          className="rounded-full bg-[#2C3E50] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#40566D]"
        >
          Login
        </Link>
      </header>

      <section className="flex flex-1 items-center justify-center px-6 py-20">
        <div className="w-full max-w-3xl text-center">
          <p className="mb-5 text-sm font-semibold tracking-[0.25em] text-[#8B735F]">
            BABYCUDDLEPH BUSINESS MANAGEMENT
          </p>

          <h1 className="font-display text-4xl font-semibold leading-tight sm:text-6xl">
            Business Documents,
            <br />
            Made Simple.
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-[#64748B] sm:text-lg">
            Manage your business documents in one place. Create, organize,
            track, and send professional documents with ease.
          </p>

          <Link
            href="/login"
            className="mt-9 inline-flex items-center justify-center rounded-full bg-[#2C3E50] px-9 py-3.5 text-sm font-semibold text-white transition hover:bg-[#40566D]"
          >
            Access Your Account
          </Link>

          <div className="mt-20 grid grid-cols-1 gap-5 text-left sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E8E2DC] bg-white p-6">
              <h2 className="font-semibold">Create</h2>
              <p className="mt-2 text-sm leading-6 text-[#64748B]">
                Prepare professional business documents.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E8E2DC] bg-white p-6">
              <h2 className="font-semibold">Organize</h2>
              <p className="mt-2 text-sm leading-6 text-[#64748B]">
                Keep your business records organized and accessible.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E8E2DC] bg-white p-6">
              <h2 className="font-semibold">Manage</h2>
              <p className="mt-2 text-sm leading-6 text-[#64748B]">
                Track, send, and manage your documents efficiently.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E8E2DC] px-6 py-5 text-center text-xs text-[#64748B]">
        © {new Date().getFullYear()} BabyCuddlePH. All rights reserved.
      </footer>
    </main>
  );
}
