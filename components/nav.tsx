"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun, Search } from "lucide-react";
export default function Nav() {
  const path = usePathname();
  return (
    <header>
      <div className="wrap bar">
        <Link href="/" className="brand">
          <svg
            viewBox="0 0 36 36"
            width="22"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M18 1 35 10 18 19 1 10Z M1 17l4-2.2 13 7 13-7 4 2.2-17 9zM1 24l4-2.2 13 7 13-7 4 2.2-17 9z" />
          </svg>
          StackUp
        </Link>
        <nav aria-label="주 메뉴">
          {[
            ["/articles", "아티클"],
            ["/books", "Books"],
            ["/patch-notes", "패치노트"],
          ].map(([url, name]) => (
            <Link
              key={url}
              href={url}
              aria-current={
                path === url || path.startsWith(url + "/") ? "page" : undefined
              }
            >
              {name}
            </Link>
          ))}
        </nav>
        <div className="tools">
          <Link href="/articles#search" aria-label="아티클 검색">
            <Search />
          </Link>
          <button
            aria-label="밝은 테마와 어두운 테마 전환"
            onClick={() => {
              const dark = document.documentElement.classList.toggle("dark");
              try {
                localStorage.setItem("theme", dark ? "dark" : "light");
              } catch {}
            }}
          >
            <Moon className="moon" />
            <Sun className="sun" />
          </button>
        </div>
      </div>
    </header>
  );
}
