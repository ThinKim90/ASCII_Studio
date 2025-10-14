import Link from "next/link";

export default function Home() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-16 px-4 py-16 sm:px-6 lg:px-8">
      <section className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div className="space-y-6">
          <div className="inline-flex rounded-sm border border-[#3bff99]/60 px-3 py-1 text-xs uppercase tracking-[0.4em] text-[#3bff99]/80">
            Retro Terminal Experience
          </div>
          <h1 className="text-4xl leading-snug text-[#f3fff6] sm:text-5xl">
            Turn any image or GIF into pulse-pounding ASCII art.
          </h1>
          <p className="max-w-xl text-lg text-[#abf4c9]/80">
            업로드하거나 링크만 붙여넣으면, 90년대 맥 터미널 감성으로
            재탄생한 ASCII 아트가 바로 생성됩니다. 프리셋과 품질, 컬러를 자유롭게
            조정하세요.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              href="/editor"
              className="rounded border border-[#3bff99] bg-[#3bff99]/10 px-6 py-3 text-lg uppercase tracking-[0.3em] text-[#3bff99] transition hover:bg-[#3bff99]/20"
            >
              편집 시작하기
            </Link>
            <a
              href="#how-it-works"
              className="rounded border border-[#3bff99]/50 px-6 py-3 text-lg uppercase tracking-[0.3em] text-[#abf4c9]/80 transition hover:border-[#3bff99] hover:text-[#3bff99]"
            >
              사용 방법
            </a>
          </div>
        </div>
        <div className="relative">
          <div className="rounded-lg border border-[#3bff99]/50 bg-black/40 p-6 shadow-[0_0_40px_rgba(59,255,153,0.15)]">
            <div className="mb-4 flex items-center justify-between text-xs uppercase text-[#3bff99]/70">
              <span>ASCII Preview</span>
              <span>fps 12 · preset retro</span>
            </div>
            <pre className="overflow-hidden rounded bg-[#020509]/80 p-4 font-mono text-[10px] leading-[1.2] text-[#3bff99]/90">
{`@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@%%%%%@@@@@@@@@%%%%%%@@@@@@@
@@@@@@%%%%+++===%%%%%%%===+++%%%@@@@@
@@@@@%%%++::::---+++=---::::++%%@@@@@
@@@@%%%+::-==++++=====++++==-:+%%%@@@
@@@%%%%--=++==--:::::::--==++--%%%%@@
@@@%%%+-=++=---:::::::----=++=-+%%@@@
@@@%%%+=++++=---::::::---=++++=+%%@@@
@@@%%%+=+++*#*=--::::--=*#*+++==%%@@@
@@@%%%+=++++===--::::--===++++=+%%@@@
@@@@%%#+==----::::.:::::----==+%%%@@@
@@@@%%%++=-:::::+@@@@+:::::-=+%%%@@@@
@@@@@@@%%*+--:::-*@@#-:::--+*%@@@@@@@
@@@@@@@@@%%#+=-:::::::--=+*%@@@@@@@@@
@@@@@@@@@@@@@%%*+===+*#%@@@@@@@@@@@@@`}
            </pre>
          </div>
        </div>
      </section>

      <section className="grid gap-8 md:grid-cols-3">
        {[
          {
            title: "이미지 · GIF 지원",
            desc: "PNG, JPG, WebP, GIF를 업로드하거나 URL로 불러와 ASCII 아트로 변환하세요.",
          },
          {
            title: "프리셋 & 커스터마이즈",
            desc: "기본 프리셋에서 시작하고 문자 집합, 밝기, 컬러 모드를 자유롭게 변경할 수 있습니다.",
          },
          {
            title: "다운로드 준비 완료",
            desc: "PNG, TXT, GIF(애니메이션 업로드 시)로 결과물을 내보내고 공유하세요.",
          },
        ].map((feature) => (
          <div
            key={feature.title}
            className="rounded-lg border border-[#3bff99]/40 bg-black/30 p-6 shadow-[0_0_24px_rgba(59,255,153,0.08)]"
          >
            <h3 className="text-xl text-[#f3fff6]">{feature.title}</h3>
            <p className="mt-4 text-sm text-[#abf4c9]/80">{feature.desc}</p>
          </div>
        ))}
      </section>

      <section
        id="how-it-works"
        className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-center"
      >
        <div className="space-y-4">
          <h2 className="text-3xl text-[#f3fff6]">어떻게 동작하나요?</h2>
          <p className="text-sm text-[#abf4c9]/80">
            서버리스 파이프라인이 이미지를 분석하고 원하는 품질과 프리셋에 맞춰
            ASCII 문자로 다시 구성합니다. GIF의 경우 프레임 간격도 그대로
            유지됩니다.
          </p>
        </div>
        <ol className="space-y-6 border-l border-[#3bff99]/40 pl-6">
          {[
            {
              step: "01",
              title: "이미지 업로드 또는 링크 붙여넣기",
              desc: "5MB 이하 파일을 드래그 & 드롭하거나 URL을 입력하면 바로 분석이 시작됩니다.",
            },
            {
              step: "02",
              title: "프리셋 선택 및 세부 조정",
              desc: "문자 세트, 품질(low/mid/high), 컬러 모드, 밝기/감마 값을 조정해 나만의 스타일 완성.",
            },
            {
              step: "03",
              title: "변환 실행 및 다운로드",
              desc: "변환 버튼을 누르면 ASCII 프리뷰가 나타나고, 원하는 포맷으로 내보낼 수 있습니다.",
            },
          ].map((item) => (
            <li key={item.step} className="relative pl-10">
              <span className="absolute left-0 top-0 rounded-sm border border-[#3bff99] px-2 py-1 text-xs text-[#3bff99]/90">
                {item.step}
              </span>
              <h3 className="text-lg text-[#f3fff6]">{item.title}</h3>
              <p className="mt-2 text-sm text-[#abf4c9]/80">{item.desc}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
