import Link from "next/link";

const LANGUAGES = [
  { code: "ko", label: "KO" },
  { code: "en", label: "EN" },
];

export function Header() {
  return (
    <header className="border-b border-[#3bff99]/40 bg-black/40 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2">
          <div className="rounded-sm border border-[#3bff99] px-2 py-1 font-mono text-xs uppercase tracking-[0.2em] text-[#3bff99]">
            ASCII Studio
          </div>
          <nav className="hidden items-center gap-4 text-sm text-[#3bff99]/80 sm:flex">
            <Link
              href="/"
              className="hover:text-[#3bff99] hover:underline hover:underline-offset-4"
            >
              Home
            </Link>
            <Link
              href="/editor"
              className="hover:text-[#3bff99] hover:underline hover:underline-offset-4"
            >
              Editor
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-xs uppercase tracking-widest text-[#3bff99]/80 sm:block">
            Language
          </div>
          <div className="flex items-center gap-1">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className="rounded-sm border border-[#3bff99]/40 px-2 py-1 font-mono text-xs text-[#3bff99]/80 transition hover:border-[#3bff99] hover:text-[#3bff99]"
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
