import React, { useId } from "react";
import { MAP, ROAD_PATH } from "./city";

const ISLAND =
  "M44 470 C28 398 74 352 122 320 C142 226 212 178 288 150 C350 70 470 62 556 96 C640 52 760 56 826 116 C916 142 968 224 958 312 C984 392 936 470 858 484 C788 540 690 520 622 498 C540 548 430 530 372 486 C290 536 196 552 130 530 C84 530 54 506 44 470 Z";

/** The city drawn from above. The pause menu shows all of it, the radar a part. */
function CityMap() {
  const id = `map${useId().replace(/\W/g, "")}`;
  return (
    <g className="city" fill="none">
      <defs>
        <pattern id={`${id}-streets`} width="46" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
          <path d="M0 0 H46 M0 0 V34" className="city-street" />
        </pattern>
        <clipPath id={`${id}-land`}>
          <path d={ISLAND} />
        </clipPath>
      </defs>
      <rect x="-600" y="-600" width={MAP.width + 1200} height={MAP.height + 1200} className="city-sea" />
      <path d={ISLAND} className="city-beach" />
      <path d={ISLAND} className="city-land" />
      <g clipPath={`url(#${id}-land)`}>
        <rect width={MAP.width} height={MAP.height} fill={`url(#${id}-streets)`} />
        <path className="city-park" d="M300 236 q60-34 104 8 q20 50-30 74 q-66 16-86-24 Z M640 400 q74-30 130 14 q10 54-60 66 q-72-10-70-80 Z M806 168 q48-10 76 30 q-6 48-52 46 q-40-28-24-76 Z" />
        <path className="city-water" d="M196 392 q60-26 120 6 q30 40-26 60 q-84 10-94-66 Z M470 214 q38-18 62 14 q-4 34-44 34 q-34-14-18-48 Z" />
        <path className="city-block" d="M356 118 h34 v28 h-34 Z M400 108 h22 v34 h-22 Z M478 116 h40 v22 h-40 Z M536 388 h48 v30 h-48 Z M596 412 h26 v42 h-26 Z M690 108 h28 v36 h-28 Z M770 112 h34 v24 h-34 Z M150 344 h30 v24 h-30 Z M880 300 h34 v22 h-34 Z M440 440 h40 v28 h-40 Z" />
      </g>
      {/* The pier and the airstrip */}
      <path className="city-pier" d="M286 532 V592 M268 592 H304 M912 212 L980 176" />
      <path className="city-road-edge" d={ROAD_PATH} />
      <path className="city-road" d={ROAD_PATH} />
      <path className="city-road-line" d={ROAD_PATH} />
    </g>
  );
}

export default CityMap;
