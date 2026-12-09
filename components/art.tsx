// Shared vector artwork for the request path and article covers.
const ink = "#192d55";
function Rack({ purple = false }: { purple?: boolean }) {
  const side = purple ? "#8563ec" : "#4579ff",
    face = purple ? "#d8ccff" : "#b8d6ff";
  return (
    <>
      {[32, 8, -16].map((y) => (
        <g key={y} transform={"translate(0 " + y + ")"}>
          <path fill={face} d="M-39 -7 0 10 0 31 -39 13Z" />
          <path fill={side} d="M0 10 38 -8 38 13 0 31Z" />
          <path fill="#f5f8ff" d="M-39 -7 -2 -25 38 -8 0 10Z" />
          <path d="m-31 4 13 6" strokeWidth="3" />
          <circle cx="-9" cy="14" r="2.3" fill="#25edb6" strokeWidth="1.3" />
          <path d="m22 7 0 6m5-8v6m5-8v6" opacity=".55" strokeWidth="1.5" />
        </g>
      ))}
    </>
  );
}
function Laptop() {
  return (
    <g>
      <path d="M-14 8v-54l6-3 57 24v54l-6 4" fill="#79a3ff" />
      <path d="M-14 -46 43 -22v55l-57 -25Z" fill="#edf6ff" />
      <path d="M-14 -46 43 -22v11l-57 -24Z" fill="#5585ff" />
      <path d="m-8 -38 1 .5m4 1.6 1 .5m4 1.6 1 .5" stroke="white" />
      <g
        transform="matrix(1 .42 0 1 14 -4)"
        fill="none"
        stroke="#265bf7"
        strokeWidth="3.2"
      >
        <path d="M-8 -6 -15 1 -8 8 M8 -6 15 1 8 8 M3 -10 -3 12" />
      </g>
      <path d="M-48 26 10 51 43 33 49 29v7L10 58 -48 33Z" fill="#6894ff" />
      <path d="M-14 8 43 33 10 51 -48 26Z" fill="#c4dbff" />
      <g transform="matrix(1 .43 -1 .54 -14 13)" strokeWidth="1.4">
        <path d="M4 0h41M4 4h41M4 8h41M18 15h12" />
      </g>
    </g>
  );
}
function Proxy() {
  return (
    <>
      <path d="M-38 -21 0 -41 38 -21 38 25 0 45 -38 25Z" fill="#24bf88" />
      <path d="M-38 -21 0 -41 38 -21 0 0Z" fill="#a0f7cc" />
      <path d="M0 0 38 -21v46L0 45Z" fill="#0c956c" />
      <path
        d="M-29 20V-5l20 35V4"
        fill="none"
        stroke="white"
        strokeWidth="5.5"
        strokeLinejoin="round"
      />
      <path d="m10 23 17-9m-17 15 10-5" stroke="#8cf3c6" strokeWidth="2" />
    </>
  );
}
export function Device({ kind }: { kind: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="-60 -59 120 128"
      stroke={ink}
      strokeWidth="2.4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse
        cx="1"
        cy="47"
        rx="46"
        ry="12"
        fill="#6375ae"
        opacity=".13"
        stroke="none"
      />
      {kind === 0 ? <Laptop /> : kind === 1 ? <Proxy /> : <Rack purple />}
    </svg>
  );
}
function Globe() {
  return (
    <>
      <circle r="52" fill="#5de3bb" />
      <path
        d="M-42 30A52 52 0 0 0 34 -39Q67 15 -42 30"
        fill="#23c69c"
        stroke="none"
      />
      <g fill="none" transform="rotate(18)">
        <ellipse rx="23" ry="52" />
        <path d="M-52 0H52M0 -52V52M-43 -29Q0 -11 43 -29M-43 29Q0 11 43 29" />
      </g>
      <path
        d="M-51 3C-127 80 115 1 67 -26L52 -26"
        fill="none"
        strokeWidth="3"
      />
      <circle cx="-66" cy="25" r="7" fill="#fff" />
      <circle cx="69" cy="-21" r="6" fill="#ffda74" />
      <g transform="translate(-85 -46) rotate(-9)">
        <rect width="58" height="29" rx="7" fill="white" />
        <text
          x="29"
          y="20"
          textAnchor="middle"
          fontSize="18"
          fontWeight="800"
          stroke="none"
          fill={ink}
        >
          DNS
        </text>
      </g>
    </>
  );
}
function Database() {
  return (
    <>
      <g transform="translate(-18 -3)">
        {[30, 6, -18].map((y) => (
          <g key={y} transform={"translate(0 " + y + ")"}>
            <path d="M-45 -12v24c0 25 90 25 90 0v-24" fill="#ab91ff" />
            <path d="M-36 1v17m7-14v17" stroke="#d8caff" strokeWidth="4" />
            <ellipse cy="-12" rx="45" ry="17" fill="#e8dfff" />
            <circle cx="28" cy="15" r="2.8" fill="white" />
          </g>
        ))}
      </g>
      <path d="m51 23 32 30q3 8-9 11L43 33" fill="#744de4" />
      <circle cx="33" cy="11" r="32" fill="#fbfaff" />
      <circle cx="33" cy="11" r="24" fill="#d9eaff" />
      <path d="M20 3h26M20 11h26M20 19h26M28 0v21" stroke="#5268bc" />
    </>
  );
}
export function Cover({ kind }: { kind: string }) {
  const n = kind === "nginx",
    d = kind === "dns";
  return (
    <svg
      className={"cover " + kind}
      aria-hidden="true"
      viewBox="-180 -80 360 160"
      fill="none"
      stroke={ink}
      strokeWidth="2.6"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g opacity=".29" strokeWidth="1.3" strokeDasharray="5 6">
        <path d="M-200 25h78l19-19h55M53 14h49l26-26h75M-145 -80v23l26 26M120 86V48l-15-15" />
        <circle cx="-122" cy="25" r="4" />
        <circle cx="128" cy="-12" r="4" />
      </g>
      <g strokeWidth="2" opacity=".75">
        <path d="M-111 -18h10m-5 -5v10M97 -43h12m-6 -6v12M-90 48h8m-4 -4v8" />
        <circle cx="104" cy="33" r="3" />
        <circle cx="-130" cy="-45" r="2" />
      </g>
      <ellipse cy="55" rx="77" ry="10" fill={ink} stroke="none" opacity=".09" />
      {n ? (
        <>
          <g transform="translate(-17 -10) scale(1.18)">
            <Rack />
          </g>
          <g transform="translate(14 -42) rotate(7)">
            <path
              d="M0 6Q0 0 7 0h58q7 0 7 7v29q0 7-7 7H28L13 55V43H6q-6 0-6-6Z"
              fill="#fff"
            />
            <text
              x="36"
              y="31"
              textAnchor="middle"
              fontWeight="900"
              fontSize="29"
              stroke="none"
              fill="#e44d48"
            >
              502
            </text>
          </g>
          <path d="M-85 -29l10 9m-16 3 11 3" strokeWidth="3" />
        </>
      ) : d ? (
        <Globe />
      ) : (
        <Database />
      )}
    </svg>
  );
}
