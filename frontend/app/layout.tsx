import "./style.css";
export const metadata = {
  title: "StackUp · 하루 10분 개발 학습",
  description: "짧은 개념과 실무 퀴즈로 매일 개발 실력을 쌓아 보세요.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}catch{}",
          }}
        />
        {children}
      </body>
    </html>
  );
}
