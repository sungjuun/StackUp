import "@fontsource-variable/noto-sans-kr";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./style.css";
import Nav from "@/components/nav";
import Link from "next/link";
import { base } from "@/lib/catalog";
export const metadata = {
  metadataBase: base,
  title: {
    default: "StackUp | 직접 실험하는 개발 원리",
    template: "%s | StackUp",
  },
  description:
    "하루 5~10분, 한국어 아티클과 브라우저 시뮬레이션으로 웹, 백엔드, 서버, CS를 배워 보세요.",
  openGraph: { locale: "ko_KR", siteName: "StackUp", type: "website" },
  twitter: { card: "summary_large_image" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={GeistSans.variable + " " + GeistMono.variable}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch{}",
          }}
        />
      </head>
      <body>
        <Nav />
        <main>{children}</main>
        <footer>
          <div className="wrap footBar">
            <b>StackUp</b>
            <span className="mono">INTERACTIVE CS NOTES</span>
            <Link href="/patch-notes">패치노트</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
