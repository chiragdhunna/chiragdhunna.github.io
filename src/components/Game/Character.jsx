import React, { useId } from "react";
import "./Character.css";

// Four illustrated versions of Chirag. One face, four outfits, lit by the
// same low sun from the right. Drawn as flat shapes: light, base and shadow.
const SKIN = { light: "#ffb98a", base: "#cf8660", shade: "#8c4660" };
const HAIR = { base: "#1c0b26", light: "#6b2a5e" };

const OUTFITS = {
  engineer: { top: "#d81b74", shade: "#7a0f58", light: "#ff8a9c", tee: "#1a0b30" },
  cloud: { top: "#1f8fa8", shade: "#14406e", light: "#8ff0e4", tee: "#fff3ea" },
  comic: { top: "#3a1a68", shade: "#1c0b3a", light: "#a86bff", tee: "#ffd23f" },
  explorer: { top: "#f07a2c", shade: "#a13a2c", light: "#ffd08a", tee: "#fff3ea" },
};

const TORSO =
  "M40 520 C42 392 78 344 128 326 C152 316 166 306 172 290 L228 290 C234 306 248 316 272 326 C322 344 358 392 360 520 Z";
const FACE =
  "M147 122 Q146 66 200 66 Q254 66 253 122 L251 178 Q247 216 224 236 Q200 254 176 236 Q153 216 149 178 Z";

function Backdrop({ who, id }) {
  if (who === "engineer") {
    return (
      <>
        <rect x="-400" width="1200" height="520" fill={`url(#${id}-night)`} />
        <g className="cast-code" stroke="#ff7db7" strokeWidth="7" strokeLinecap="round" opacity="0.5">
          {[[-90, 60, 90], [-60, 88, 150], [-60, 116, 70], [-90, 144, 120], [-60, 172, 50], [-30, 200, 110], [-90, 228, 80], [290, 48, 130], [320, 76, 70], [320, 104, 150], [350, 132, 60], [320, 160, 110], [290, 188, 90], [320, 216, 140]].map(
            ([x, y, width], i) => (
              <line key={i} x1={x} x2={x + width} y1={y} y2={y} stroke={["#ff7db7", "#7ff0e4", "#ffb45e"][i % 3]} style={{ "--i": i }} />
            ),
          )}
        </g>
        <circle cx="200" cy="190" r="150" fill="#ff5ba3" opacity="0.35" />
      </>
    );
  }
  if (who === "cloud") {
    return (
      <>
        <rect x="-400" width="1200" height="520" fill={`url(#${id}-dawn)`} />
        <circle cx="262" cy="150" r="118" fill="#fff0c2" opacity="0.85" />
        <g className="cast-drift" fill="#fff3ea" opacity="0.8">
          <path d="M-120 210 q10-44 58-40 q24-44 74-20 q46-8 48 34 q34 4 30 26 Z" />
          <path d="M286 268 q8-36 48-32 q22-36 62-16 q38-6 40 28 q30 4 26 20 Z" opacity="0.75" />
        </g>
        <g fill="#14406e" opacity="0.55">
          {[-130, -84, -30, 24, 300, 352, 410, 470].map((x, i) => (
            <rect key={x} x={x} y={330 - ((i * 53) % 90)} width="42" height="200" />
          ))}
        </g>
      </>
    );
  }
  if (who === "comic") {
    return (
      <>
        <rect x="-400" width="1200" height="520" fill="#6b0f3e" />
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M${-200 + i * 50} 0 q22 260 0 520 h26 q18 -260 0 -520 Z`} fill="#3d0630" opacity="0.75" />
        ))}
        <path className="cast-spot" d="M170 -40 L230 -40 L390 520 L10 520 Z" fill="#fff0c2" opacity="0.42" />
      </>
    );
  }
  return (
    <>
      <rect x="-400" width="1200" height="520" fill={`url(#${id}-dusk)`} />
      <circle cx="120" cy="190" r="96" fill="#ffe2a8" />
      <path d="M-400 340 L-120 200 L0 300 L120 190 L270 330 L400 210 L560 320 L800 230 V520 H-400 Z" fill="#a13a6c" opacity="0.8" />
      <path d="M-400 400 Q-100 330 200 392 T800 372 V520 H-400 Z" fill="#5b1470" />
      <g className="cast-birds" stroke="#2a1038" strokeWidth="4" fill="none" strokeLinecap="round">
        <path d="M300 90 q10-12 20 0 q10-12 20 0" />
        <path d="M344 128 q8-10 16 0 q8-10 16 0" />
      </g>
    </>
  );
}

function Outfit({ who, wear }) {
  if (who === "engineer") {
    return (
      <>
        <path d="M118 334 C132 292 160 286 174 282 Q200 322 226 282 C240 286 268 292 282 334 Q236 366 200 366 Q164 366 118 334 Z" fill={wear.shade} />
        <path d="M250 296 Q274 306 282 334 Q262 348 240 356 Q256 326 250 296 Z" fill={wear.light} />
        <path d="M172 354 V424 M228 354 V414" stroke="#fff3ea" strokeWidth="5" strokeLinecap="round" />
      </>
    );
  }
  if (who === "cloud") {
    return (
      <>
        <path d="M166 300 L200 356 L234 300 L228 290 H172 Z" fill={wear.tee} />
        <path d="M200 356 V520" stroke="#ffd23f" strokeWidth="5" />
        <path d="M150 312 L166 298 L200 356 L190 384 Z M250 312 L234 298 L200 356 L210 384 Z" fill={wear.shade} />
        <path d="M54 432 Q90 420 128 432 L128 456 Q90 444 50 458 Z M346 432 Q310 420 272 432 L272 456 Q310 444 350 458 Z" fill="#fff3ea" />
      </>
    );
  }
  if (who === "comic") {
    return (
      <>
        <path d="M164 300 L186 520 H214 L236 300 L228 290 H172 Z" fill={wear.tee} />
        <path d="M130 326 L168 298 L192 420 L188 520 H150 Z" fill={wear.shade} />
        <path d="M270 326 L232 298 L208 420 L212 520 H250 Z" fill={wear.light} opacity="0.75" />
      </>
    );
  }
  return (
    <>
      <path d="M168 298 L200 344 L232 298 L228 290 H172 Z" fill={wear.tee} />
      <g fill="#fff3ea" opacity="0.85">
        {[[92, 392], [148, 446], [262, 384], [310, 440], [214, 488], [84, 480]].map(([x, y]) => (
          <g key={x + y} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((turn) => (
              <ellipse key={turn} rx="6" ry="12" cy="-12" transform={`rotate(${turn})`} />
            ))}
            <circle r="5" fill="#d81b74" />
          </g>
        ))}
      </g>
      <path d="M112 334 C104 390 108 450 122 520 M288 334 C296 390 292 450 278 520" stroke="#3a1648" strokeWidth="22" fill="none" />
    </>
  );
}

function Prop({ who }) {
  if (who === "engineer") {
    return (
      <g className="cast-type">
        <path d="M92 520 L112 404 Q114 396 122 396 H278 Q286 396 288 404 L308 520 Z" fill="#2b2140" />
        <path d="M112 404 Q114 396 122 396 H278 Q286 396 288 404 L290 412 H110 Z" fill="#ff9a7a" />
        <circle cx="200" cy="462" r="20" fill="none" stroke="#7ff0e4" strokeWidth="6" />
        <circle cx="200" cy="462" r="6" fill="#7ff0e4" />
      </g>
    );
  }
  if (who === "cloud") {
    return (
      <g className="cast-float">
        <path d="M66 372 q4-34 40-32 q20-32 58-14 q36-4 36 28 q20 6 12 24 q-4 8-16 8 H84 q-24-2-18-14 Z" fill="#fff3ea" />
        <path d="M150 326 q42-14 50 28 q20 6 12 24 q-4 8-16 8 h-30 q24-32-16-60 Z" fill="#ffc79a" />
        <path d="M100 386 V424 M136 386 V446 M172 386 V424" stroke="#7ff0e4" strokeWidth="5" strokeDasharray="4 8" />
        <circle cx="100" cy="432" r="8" fill="#ff5ba3" />
        <circle cx="136" cy="454" r="8" fill="#ffd23f" />
        <circle cx="172" cy="432" r="8" fill="#ff5ba3" />
      </g>
    );
  }
  if (who === "comic") {
    return (
      <g className="cast-mic">
        <path d="M352 520 Q350 420 296 366 L262 392 Q296 440 296 520 Z" fill="#2a1250" />
        <path d="M352 520 Q350 420 296 366 L286 374 Q332 430 334 520 Z" fill="#a86bff" />
        <path d="M248 268 L276 374" stroke="#120618" strokeWidth="17" strokeLinecap="round" />
        <circle cx="243" cy="252" r="21" fill="#5d5470" />
        <path d="M230 240 l26 22 M226 254 l22 16 M240 233 l22 20" stroke="#c9b8d8" strokeWidth="3" />
        <path d="M252 340 q-8 32 20 44 q34 10 42-18 q2-30-26-38 q-26-6-36 12 Z" fill={SKIN.base} />
        <path d="M254 344 q20-8 40 4 M254 358 q20-8 42 4" stroke={SKIN.shade} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M296 330 q22 12 18 36 q-6 18-20 20 q18-28 2-56 Z" fill={SKIN.light} />
      </g>
    );
  }
  return (
    <g className="cast-type">
      <path d="M116 432 Q120 404 156 408 H244 Q280 404 284 432 L298 488 Q300 516 278 512 Q262 508 252 486 H148 Q138 508 122 512 Q100 516 102 488 Z" fill="#1a0b30" />
      <path d="M244 408 Q280 404 284 432 L298 488 Q300 516 278 512 Q286 460 264 420 Z" fill="#7c4dff" />
      <path d="M148 432 v24 M136 444 h24" stroke="#fff3ea" strokeWidth="7" strokeLinecap="round" />
      <circle cx="244" cy="434" r="6" fill="#ff5ba3" />
      <circle cx="258" cy="448" r="6" fill="#ffd23f" />
      <circle cx="230" cy="448" r="6" fill="#7ff0e4" />
      <path d="M96 454 q-8 30 14 46 q14 6 20-8 q-2-28-14-44 q-12-6-20 6 Z" fill={SKIN.base} />
      <path d="M304 454 q8 30-14 46 q-14 6-20-8 q2-28 14-44 q12-6 20 6 Z" fill={SKIN.light} />
    </g>
  );
}

function Hair({ who }) {
  if (who === "explorer") {
    return (
      <>
        <path d="M141 128 Q132 52 200 46 Q268 52 259 128 Q256 104 246 98 H154 Q144 104 141 128 Z" fill="#d81b74" />
        <path d="M200 46 Q268 52 259 128 Q256 104 246 98 H222 Q236 70 200 46 Z" fill="#ff8a9c" />
        <path d="M150 104 Q200 86 250 104" stroke="#7a0f58" strokeWidth="9" fill="none" />
        <path d="M172 98 q28-22 56 0 Z" fill={HAIR.base} />
      </>
    );
  }
  return (
    <>
      <path d="M144 136 Q126 96 146 68 Q162 34 206 36 Q262 34 268 82 Q270 112 256 136 L252 110 Q246 98 246 88 Q216 102 188 92 Q160 88 153 112 Z" fill={HAIR.base} />
      <path d="M206 36 Q262 34 268 82 Q270 112 256 136 L252 110 Q246 98 246 88 Q252 58 206 36 Z" fill={HAIR.light} />
      <path d="M160 74 Q186 48 224 54 M170 84 Q196 66 232 72" stroke={HAIR.light} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.7" />
    </>
  );
}

function Character({ who }) {
  const id = `cast${useId().replace(/\W/g, "")}`;
  const wear = OUTFITS[who];
  return (
    <svg className={`cast-art cast-art-${who}`} viewBox="0 0 400 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-night`} x2="0" y2="1">
          <stop stopColor="#1a0b30" />
          <stop offset="1" stopColor="#6b1460" />
        </linearGradient>
        <linearGradient id={`${id}-dawn`} x2="0" y2="1">
          <stop stopColor="#5aa9d6" />
          <stop offset="0.6" stopColor="#ffc79a" />
          <stop offset="1" stopColor="#ff8fa8" />
        </linearGradient>
        <linearGradient id={`${id}-dusk`} x2="0" y2="1">
          <stop stopColor="#c92f74" />
          <stop offset="0.7" stopColor="#ffa35e" />
        </linearGradient>
        <linearGradient id={`${id}-lens`} x2="0" y2="1">
          <stop stopColor="#2a0f3d" />
          <stop offset="0.55" stopColor="#ff5ba3" />
          <stop offset="1" stopColor="#ffd08a" />
        </linearGradient>
        <clipPath id={`${id}-torso`}>
          <path d={TORSO} />
        </clipPath>
        <clipPath id={`${id}-face`}>
          <path d={FACE} />
        </clipPath>
        <clipPath id={`${id}-lenses`}>
          <path d="M153 134 H197 L193 158 Q188 173 173 172 Q157 171 155 156 Z M205 134 H249 L247 156 Q245 171 229 172 Q214 173 209 158 Z" />
        </clipPath>
      </defs>
      <Backdrop who={who} id={id} />
      <g className="cast-body">
        <path d={TORSO} fill={wear.top} />
        <g clipPath={`url(#${id}-torso)`}>
          <path d="M20 540 V300 H150 Q124 400 162 540 Z" fill={wear.shade} />
          <path d="M296 322 Q366 360 372 540 H338 Q344 400 296 322 Z" fill={wear.light} />
        </g>
        <path d="M172 222 V292 Q200 322 228 292 V222 Z" fill={SKIN.shade} />
        <path d="M214 240 H228 V292 Q222 300 212 304 Z" fill={SKIN.base} />
        <Outfit who={who} wear={wear} />
        <g transform="translate(0 22)">
        <g className="cast-head">
          <ellipse cx="146" cy="160" rx="10" ry="17" fill={SKIN.shade} />
          <ellipse cx="254" cy="160" rx="10" ry="17" fill={SKIN.light} />
          <path d={FACE} fill={SKIN.base} />
          <g clipPath={`url(#${id}-face)`}>
            <path d="M130 50 H188 L182 128 L196 164 L180 184 L192 204 L176 260 H130 Z" fill={SKIN.shade} />
            <path d="M260 100 V240 H216 Q240 210 241 172 L242 112 Z" fill={SKIN.light} />
          </g>
          <path d="M184 212 Q204 224 224 207" stroke="#4a1238" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M202 172 L212 187 Q206 193 196 190" fill="none" stroke={SKIN.shade} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M158 124 Q176 114 192 122 M210 122 Q228 114 244 124" stroke={HAIR.base} strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M149 132 H251 L249 142 H205 Q201 138 197 142 H151 Z" fill="#12061a" />
          <g clipPath={`url(#${id}-lenses)`}>
            <rect x="148" y="130" width="104" height="46" fill={`url(#${id}-lens)`} />
            <path className="cast-glint" d="M120 180 L140 126 H154 L134 180 Z" fill="#fff" opacity="0.75" />
          </g>
          <Hair who={who} />
          {who === "engineer" ? (
            <>
              <path d="M138 156 Q128 30 200 26 Q272 30 262 156" stroke="#2a1038" strokeWidth="13" fill="none" />
              <path d="M206 26 Q272 34 262 156" stroke="#ffb45e" strokeWidth="5" fill="none" />
              <rect x="125" y="138" width="22" height="48" rx="10" fill="#7a0f58" />
              <rect x="253" y="138" width="22" height="48" rx="10" fill="#ff5ba3" />
            </>
          ) : null}
        </g>
        </g>
        <Prop who={who} />
      </g>
    </svg>
  );
}

export default Character;
