import Image from "next/image";

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/**
 * A quiet cartographic field used behind editorial content. It is decorative,
 * not a representation of a live drainage network.
 */
export function TopographicField({ className = "", dark = false }: { className?: string; dark?: boolean }) {
  return (
    <div className={cx("topographic-field", dark ? "topographic-field-dark" : "", className)} aria-hidden="true">
      <svg viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" focusable="false">
        <g className="topographic-field-grid">
          <path d="M0 120H1440M0 240H1440M0 360H1440M0 480H1440M0 600H1440" />
          <path d="M120 0V720M360 0V720M600 0V720M840 0V720M1080 0V720M1320 0V720" />
        </g>
        <g className="topographic-field-contours">
          <path d="M-100 170C90 40 210 210 370 120S650 30 790 130s290 70 420-30 250-30 360 40" />
          <path d="M-120 220C70 90 220 260 390 165S650 80 810 175s290 65 420-35 240-20 350 45" />
          <path d="M-140 275C50 145 230 315 410 220S660 135 830 230s290 60 420-40 240-15 350 50" />
          <path d="M-160 335C30 200 240 370 430 275S680 190 850 285s290 55 420-45 240-10 350 55" />
          <path d="M-180 400C10 260 250 430 450 335S700 250 870 345s290 50 420-50 240-5 350 60" />
          <path d="M-200 470C-10 325 260 495 470 400S720 315 890 410s290 45 420-55 240 0 350 65" />
          <path d="M-220 545C-30 395 270 565 490 470S740 385 910 480s290 40 420-60 240 5 350 70" />
          <path d="M-240 625C-50 470 280 640 510 545S760 460 930 555s290 35 420-65 240 10 350 75" />
        </g>
        <g className="topographic-field-crosshairs">
          <path d="M1110 92v34m-17-17h34M280 560v34m-17-17h34M760 280v28m-14-14h28" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Editorial spatial study for the hero and network stories. The paths are
 * intentionally abstract and are labelled as illustrative in the UI.
 */
export function LivingCityAtlas({ className = "" }: { className?: string }) {
  return (
    <div className={cx("living-atlas", className)}>
      <div className="living-atlas__image">
        <Image
          src="/hero-drainage.jpg"
          alt="Illustrative urban drainage channel beside a city road"
          fill
          priority
          sizes="(max-width: 1024px) 92vw, 46vw"
          className="object-cover"
        />
      </div>
      <div className="living-atlas__wash" aria-hidden="true" />
      <svg className="living-atlas__drawing" viewBox="0 0 720 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <g className="living-atlas-grid">
          <path d="M0 112H720M0 224H720M0 336H720M0 448H720M144 0V560M288 0V560M432 0V560M576 0V560" />
        </g>
        <g className="living-atlas-contours">
          <path d="M-30 98C100 10 190 150 310 82S530 20 750 118" />
          <path d="M-40 150C90 62 200 202 325 132S540 75 760 170" />
          <path d="M-50 205C80 115 210 255 340 185S550 130 770 225" />
          <path d="M-60 465C80 375 210 515 340 445S550 390 770 485" />
          <path d="M-70 520C60 430 220 570 350 500S560 445 780 540" />
        </g>
        <g className="living-atlas-network">
          <path className="living-network-line" d="M62 486C148 438 142 350 242 326S370 278 410 190 530 116 666 72" />
          <path className="living-network-line living-network-line-secondary" d="M242 326C300 374 366 396 438 366S552 292 640 306" />
          <path className="living-network-line living-network-line-tertiary" d="M410 190C350 152 300 132 222 142S108 184 54 164" />
          <path className="living-network-line living-network-line-tertiary" d="M438 366C486 424 558 452 666 438" />
        </g>
        <g className="living-atlas-nodes">
          <circle cx="62" cy="486" r="5" />
          <circle cx="242" cy="326" r="7" />
          <circle cx="410" cy="190" r="5" />
          <circle cx="666" cy="72" r="7" />
          <circle cx="438" cy="366" r="5" />
          <circle cx="640" cy="306" r="5" />
          <circle cx="54" cy="164" r="4" />
        </g>
        <g className="living-atlas-crosshair">
          <path d="M410 154v72M374 190h72" />
          <circle cx="410" cy="190" r="22" />
        </g>
      </svg>
      <div className="living-atlas__topline">
        <span className="living-atlas__index">LUSA / 01</span>
        <span className="living-atlas__status"><span /> Spatial study</span>
      </div>
      <div className="living-atlas__coordinates" aria-label="Lusaka pilot coordinates">
        <span>15°23′15″ S</span>
        <span>28°17′25″ E</span>
      </div>
      <div className="living-atlas__caption">
        <span className="living-atlas__caption-line" />
        <div>
          <strong>Urban drainage, in context</strong>
          <span>Illustrative spatial language · not live asset data</span>
        </div>
      </div>
      <div className="living-atlas__marker living-atlas__marker-one" aria-hidden="true"><span /></div>
      <div className="living-atlas__marker living-atlas__marker-two" aria-hidden="true"><span /></div>
    </div>
  );
}

/** A wider, lighter network study used in editorial sections. */
export function NetworkStudy({ className = "" }: { className?: string }) {
  return (
    <div className={cx("network-study", className)} aria-hidden="true">
      <div className="network-study__image">
        <Image
          src="/hero-drainage.jpg"
          alt=""
          fill
          sizes="(max-width: 1024px) 92vw, 46vw"
          className="object-cover"
        />
      </div>
      <div className="network-study__wash" />
      <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid meet" focusable="false">
        <g className="network-study-grid">
          <path d="M0 105H1200M0 210H1200M0 315H1200M150 0V420M300 0V420M450 0V420M600 0V420M750 0V420M900 0V420M1050 0V420" />
        </g>
        <g className="network-study-contours">
          <path d="M-40 80C130-20 240 150 420 70S730 10 900 100s220 40 340-10" />
          <path d="M-60 135C110 35 250 205 435 125S740 65 915 155s220 35 340-15" />
          <path d="M-80 350C90 250 250 420 435 340S740 280 920 370s220 35 340-15" />
          <path d="M-100 405C70 305 260 475 450 395S750 335 935 425s220 30 340-20" />
        </g>
        <g className="network-study-paths">
          <path className="living-network-line" d="M40 330C160 300 170 190 300 210S470 300 590 220 760 100 920 150s170 80 250 40" />
          <path className="living-network-line living-network-line-secondary" d="M300 210C370 120 480 90 590 130S760 260 900 280s180-30 270-90" />
          <path className="living-network-line living-network-line-tertiary" d="M590 220C650 300 760 340 900 280" />
        </g>
        <g className="network-study-nodes">
          <circle cx="300" cy="210" r="6" /><circle cx="590" cy="220" r="6" /><circle cx="920" cy="150" r="6" /><circle cx="900" cy="280" r="5" />
        </g>
      </svg>
    </div>
  );
}
