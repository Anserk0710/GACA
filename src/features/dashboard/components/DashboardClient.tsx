"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Button, Empty } from "antd";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight";
import { FileTextIcon } from "@phosphor-icons/react/dist/csr/FileText";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { QrCodeIcon } from "@phosphor-icons/react/dist/csr/QrCode";
import type { DashboardData } from "@/features/dashboard/actions";
import styles from "./dashboard.module.css";

type DashboardClientProps = {
  data: DashboardData;
  quickActionPermissions: {
    canCreateAsset: boolean;
    canScan: boolean;
    canViewReports: boolean;
  };
};

type DimensionKey = "status" | "condition" | "branch" | "category";
type ChartType = "donut" | "bar";

type ChartItem = {
  key: string;
  label: string;
  shortLabel: string;
  value: number;
  color: string;
  note: string;
};

const numberFmt = new Intl.NumberFormat("id-ID");

const STATUS_COLORS: Record<string, string> = {
  IN_USE: "#304b8e",
  AVAILABLE: "#14714f",
  UNDER_MAINTENANCE: "#905309",
  BROKEN: "#b52f36",
  LOST: "#647594",
};

const STATUS_NOTES: Record<string, string> = {
  IN_USE: "Aktif digunakan oleh karyawan atau unit kerja",
  AVAILABLE: "Siap pakai di gudang atau ruang simpan",
  UNDER_MAINTENANCE: "Sedang menjalani servis atau kalibrasi terjadwal",
  BROKEN: "Memerlukan perbaikan lanjutan atau penghapusan",
  LOST: "Dalam proses penelusuran dan berita acara",
};

const CONDITION_COLORS: Record<string, string> = {
  GOOD: "#14714f",
  FAIR: "#4688bd",
  NEED_REPAIR: "#905309",
  BROKEN: "#b52f36",
  LOST: "#647594",
};

const CONDITION_NOTES: Record<string, string> = {
  GOOD: "Kondisi fisik prima tanpa kendala fungsi",
  FAIR: "Masih layak operasional dengan pemakaian normal",
  NEED_REPAIR: "Terdapat penurunan fungsi ringan atau sedang",
  BROKEN: "Tidak dapat beroperasi secara normal",
  LOST: "Belum ditemukan saat pemeriksaan terakhir",
};

const FALLBACK_COLORS = ["#304b8e", "#4688bd", "#83d7ea", "#647594"];

const DIMENSION_META: Record<
  DimensionKey,
  { tabLabel: string; title: string; subtitle: string }
> = {
  status: {
    tabLabel: "Status",
    title: "Status aset",
    subtitle: "Distribusi ketersediaan dan status operasional aset",
  },
  condition: {
    tabLabel: "Kondisi",
    title: "Kondisi aset",
    subtitle: "Evaluasi kondisi fisik aset berdasarkan data terkini",
  },
  branch: {
    tabLabel: "Cabang",
    title: "Aset per cabang",
    subtitle: "Perbandingan jumlah aset di setiap kantor cabang",
  },
  category: {
    tabLabel: "Kategori",
    title: "Aset per kategori",
    subtitle: "Komposisi inventaris menurut kategori master",
  },
};

const DIMENSION_OPTIONS: Array<{ value: DimensionKey; label: string }> = [
  { value: "status", label: "Status" },
  { value: "condition", label: "Kondisi" },
  { value: "branch", label: "Cabang" },
  { value: "category", label: "Kategori" },
];

const CHART_TYPE_OPTIONS: Array<{ value: ChartType; label: string }> = [
  { value: "donut", label: "Donut" },
  { value: "bar", label: "Bar" },
];

const ALL_DIMENSIONS: DimensionKey[] = [
  "status",
  "condition",
  "branch",
  "category",
];

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

function formatPct(value: number, total: number) {
  if (total <= 0) return "0,0%";
  return (
    ((value / total) * 100).toLocaleString("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) + "%"
  );
}

function truncateLabel(label: string, maxLen = 14) {
  return label.length > maxLen ? label.slice(0, maxLen - 1) + "…" : label;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeDonutArc(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number,
) {
  const sweep = endAngle - startAngle;
  if (sweep <= 0) return "";
  if (sweep >= 359.9) {
    // Draw two half-arcs so a single 100% slice never degenerates.
    const topOuter = polarToCartesian(cx, cy, outerR, 0);
    const botOuter = polarToCartesian(cx, cy, outerR, 180);
    const topInner = polarToCartesian(cx, cy, innerR, 0);
    const botInner = polarToCartesian(cx, cy, innerR, 180);
    return [
      `M ${topOuter.x.toFixed(2)} ${topOuter.y.toFixed(2)}`,
      `A ${outerR} ${outerR} 0 1 1 ${botOuter.x.toFixed(2)} ${botOuter.y.toFixed(2)}`,
      `A ${outerR} ${outerR} 0 1 1 ${topOuter.x.toFixed(2)} ${topOuter.y.toFixed(2)}`,
      `M ${topInner.x.toFixed(2)} ${topInner.y.toFixed(2)}`,
      `A ${innerR} ${innerR} 0 1 0 ${botInner.x.toFixed(2)} ${botInner.y.toFixed(2)}`,
      `A ${innerR} ${innerR} 0 1 0 ${topInner.x.toFixed(2)} ${topInner.y.toFixed(2)}`,
      "Z",
    ].join(" ");
  }
  const gap = Math.min(1.6, sweep * 0.25);
  const s = startAngle + gap / 2;
  const e = endAngle - gap / 2;
  const largeArc = e - s > 180 ? 1 : 0;
  const p1 = polarToCartesian(cx, cy, outerR, e);
  const p2 = polarToCartesian(cx, cy, outerR, s);
  const p3 = polarToCartesian(cx, cy, innerR, s);
  const p4 = polarToCartesian(cx, cy, innerR, e);
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 1 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function groupForDonut(items: ChartItem[]): ChartItem[] {
  if (items.length <= 6) return items;
  const head = items.slice(0, 5);
  const tail = items.slice(5);
  const otherValue = tail.reduce((sum, item) => sum + item.value, 0);
  return [
    ...head,
    {
      key: "__other__",
      label: "Lainnya",
      shortLabel: "Lainnya",
      value: otherValue,
      color: "#647594",
      note: `Gabungan ${tail.length} kelompok dengan jumlah lebih kecil`,
    },
  ];
}

function SlidingNumber({ value }: { value: number }) {
  const formatted = numberFmt.format(value);
  const chars = formatted.split("");

  return (
    <span className={styles.odo} aria-label={formatted}>
      {chars.map((ch, idx) => {
        if (!/[0-9]/.test(ch)) {
          return (
            <span key={`sep-${idx}`} className={styles.odoStatic} aria-hidden="true">
              {ch}
            </span>
          );
        }
        const digit = Number(ch);
        const currentDigitIndex = chars
          .slice(0, idx)
          .filter((prev) => /[0-9]/.test(prev)).length;
        const reelStyle = {
          "--target-y": `${-digit * 1.12}em`,
          "--digit-i": currentDigitIndex,
        } as CSSProperties;

        return (
          <span key={`d-${idx}`} className={styles.odoCol} aria-hidden="true">
            <span className={styles.odoReel} style={reelStyle}>
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

function GlidingSegmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
}) {
  const groupRef = useRef<HTMLDivElement>(null);
  const glideRef = useRef<HTMLSpanElement>(null);

  const syncGlide = useCallback((instant: boolean) => {
    const group = groupRef.current;
    const glide = glideRef.current;
    if (!group || !glide) return;
    const active = group.querySelector<HTMLButtonElement>(
      'button[aria-pressed="true"]',
    );
    if (!active || active.offsetWidth === 0) return;
    if (instant) {
      const prev = glide.style.transition;
      glide.style.transition = "none";
      glide.style.width = `${active.offsetWidth}px`;
      glide.style.transform = `translateX(${active.offsetLeft}px)`;
      glide.style.opacity = "1";
      void glide.offsetWidth;
      glide.style.transition = prev;
    } else {
      glide.style.width = `${active.offsetWidth}px`;
      glide.style.transform = `translateX(${active.offsetLeft}px)`;
      glide.style.opacity = "1";
    }
  }, []);

  const hasMountedRef = useRef(false);

  useEffect(() => {
    syncGlide(!hasMountedRef.current);
    hasMountedRef.current = true;
  }, [value, syncGlide]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => syncGlide(true));
    observer.observe(group);
    return () => observer.disconnect();
  }, [syncGlide]);

  return (
    <div ref={groupRef} className={styles.segmented} role="group" aria-label={label}>
      <span ref={glideRef} className={styles.segGlide} aria-hidden="true" />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.segBtn}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function DashboardClient({
  data: { summary, charts },
  quickActionPermissions: permissions,
}: DashboardClientProps) {
  const [activeDim, setActiveDim] = useState<DimensionKey>("status");
  const [chartType, setChartType] = useState<ChartType>("donut");
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [tooltipItem, setTooltipItem] = useState<ChartItem | null>(null);
  const [tooltipGliding, setTooltipGliding] = useState(false);

  const tooltipRef = useRef<HTMLDivElement>(null);
  const tooltipOpenRef = useRef(false);
  const maskUid = useId().replace(/:/g, "");

  const dimensions = useMemo<Record<DimensionKey, ChartItem[]>>(() => {
    const statusItems: ChartItem[] = [...charts.assetByStatus]
      .sort((a, b) => b.value - a.value)
      .map((s, idx) => ({
        key: s.key,
        label: s.label,
        shortLabel: s.label,
        value: s.value,
        color: STATUS_COLORS[s.key] ?? FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
        note: STATUS_NOTES[s.key] ?? "Status operasional aset",
      }));

    const conditionItems: ChartItem[] = [...charts.conditions]
      .sort((a, b) => b.value - a.value)
      .map((c, idx) => ({
        key: c.key,
        label: c.label,
        shortLabel: c.label,
        value: c.value,
        color:
          CONDITION_COLORS[c.key] ?? FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
        note: CONDITION_NOTES[c.key] ?? "Kondisi fisik aset",
      }));

    const branchItems: ChartItem[] = [...charts.branches]
      .sort((a, b) => b.value - a.value)
      .map((b, idx) => ({
        key: b.key,
        label: b.label,
        shortLabel: b.name,
        value: b.value,
        color: FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
        note: `Aset terdaftar di cabang ${b.name}`,
      }));

    const categoryItems: ChartItem[] = [...charts.categories]
      .sort((a, b) => b.value - a.value)
      .map((c, idx) => ({
        key: c.key,
        label: c.label,
        shortLabel: c.name,
        value: c.value,
        color: FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
        note: `Kelompok kategori ${c.name}`,
      }));

    return {
      status: statusItems,
      condition: conditionItems,
      branch: branchItems,
      category: categoryItems,
    };
  }, [charts]);

  const totalAssets = summary.totalAssets;
  const healthyCount = summary.inUseAssets + summary.available;
  const stageItems = dimensions[activeDim];
  const donutItems = useMemo(() => groupForDonut(stageItems), [stageItems]);
  const secondaryDims = useMemo(
    () => ALL_DIMENSIONS.filter((dim) => dim !== activeDim),
    [activeDim],
  );

  const activeStageItem = useMemo(() => {
    if (!hoveredKey) return null;
    const pool = chartType === "donut" ? donutItems : stageItems;
    return pool.find((item) => item.key === hoveredKey) ?? null;
  }, [hoveredKey, chartType, donutItems, stageItems]);

  const inspectorItem = activeStageItem ?? stageItems[0] ?? null;

  const placeTooltip = useCallback((clientX: number, clientY: number) => {
    const el = tooltipRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 12;
    let left = clientX + 14;
    let top = clientY - rect.height - 12;
    if (left + rect.width + pad > window.innerWidth) {
      left = clientX - rect.width - 14;
    }
    if (left < pad) left = pad;
    if (top < pad) top = clientY + 16;
    if (top + rect.height + pad > window.innerHeight) {
      top = window.innerHeight - rect.height - pad;
    }
    el.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
  }, []);

  const showTooltipAtPointer = useCallback(
    (item: ChartItem, clientX: number, clientY: number) => {
      setTooltipGliding(tooltipOpenRef.current);
      setTooltipItem(item);
      tooltipOpenRef.current = true;
      requestAnimationFrame(() => placeTooltip(clientX, clientY));
    },
    [placeTooltip],
  );

  const showTooltipAtElement = useCallback(
    (item: ChartItem, el: Element) => {
      const rect = el.getBoundingClientRect();
      showTooltipAtPointer(item, rect.left + rect.width / 2, rect.top);
    },
    [showTooltipAtPointer],
  );

  const hideTooltip = useCallback(() => {
    tooltipOpenRef.current = false;
    setTooltipGliding(false);
    setTooltipItem(null);
  }, []);

  useEffect(() => {
    const onDismiss = () => {
      hideTooltip();
      setHoveredKey(null);
    };
    window.addEventListener("scroll", onDismiss, { passive: true });
    window.addEventListener("resize", onDismiss, { passive: true });
    return () => {
      window.removeEventListener("scroll", onDismiss);
      window.removeEventListener("resize", onDismiss);
    };
  }, [hideTooltip]);

  const handleDimChange = useCallback(
    (next: DimensionKey) => {
      hideTooltip();
      setHoveredKey(null);
      setActiveDim(next);
    },
    [hideTooltip],
  );

  const handleChartTypeChange = useCallback(
    (next: ChartType) => {
      hideTooltip();
      setHoveredKey(null);
      setChartType(next);
    },
    [hideTooltip],
  );

  const renderDonut = () => {
    if (!donutItems.length || totalAssets <= 0) {
      return <Empty description="Belum ada data aset" />;
    }

    const size = 244;
    const cx = size / 2;
    const cy = size / 2;
    const outerR = 110;
    const innerR = 74;
    const sumValue = donutItems.reduce((acc, item) => acc + item.value, 0) || 1;
    const maskId = `gaca-donut-mask-${maskUid}-${activeDim}`;
    let angle = 0;

    return (
      <div className={styles.statusSplit}>
        <div className={styles.donutWrap}>
          <svg
            className={styles.donutSvg}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={`Grafik donut ${DIMENSION_META[activeDim].title}`}
          >
            <defs>
              <mask id={maskId}>
                <circle
                  key={`mask-${activeDim}`}
                  className={styles.donutMaskCircle}
                  cx={cx}
                  cy={cy}
                  r={92}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={64}
                  transform={`rotate(-90 ${cx} ${cy})`}
                />
              </mask>
            </defs>
            <g mask={`url(#${maskId})`}>
              {donutItems.map((item) => {
                const sweep = (item.value / sumValue) * 360;
                const d = describeDonutArc(cx, cy, outerR, innerR, angle, angle + sweep);
                angle += sweep;
                const isActive = hoveredKey === item.key;
                const isDimmed = hoveredKey !== null && !isActive;

                return (
                  <path
                    key={item.key}
                    d={d}
                    fill={item.color}
                    tabIndex={0}
                    role="graphics-symbol"
                    aria-label={`${item.label}: ${numberFmt.format(item.value)} aset (${formatPct(item.value, totalAssets)})`}
                    className={[
                      styles.donutSlice,
                      isActive ? styles.donutSliceActive : "",
                      isDimmed ? styles.dimmed : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onMouseEnter={(e) => {
                      setHoveredKey(item.key);
                      showTooltipAtPointer(item, e.clientX, e.clientY);
                    }}
                    onMouseMove={(e) => placeTooltip(e.clientX, e.clientY)}
                    onMouseLeave={() => {
                      setHoveredKey(null);
                      hideTooltip();
                    }}
                    onFocus={(e) => {
                      setHoveredKey(item.key);
                      showTooltipAtElement(item, e.currentTarget);
                    }}
                    onBlur={() => {
                      setHoveredKey(null);
                      hideTooltip();
                    }}
                  />
                );
              })}
            </g>
          </svg>
          <div className={styles.donutCenter}>
            {activeStageItem ? (
              <>
                <span
                  className={styles.donutCenterValue}
                  style={{ color: activeStageItem.color }}
                >
                  {numberFmt.format(activeStageItem.value)}
                </span>
                <span className={styles.donutCenterLabel}>
                  {activeStageItem.shortLabel}
                </span>
                <span className={styles.donutCenterSub}>
                  {formatPct(activeStageItem.value, totalAssets)}
                </span>
              </>
            ) : (
              <>
                <span className={styles.donutCenterValue}>
                  <SlidingNumber key={`donut-total-${activeDim}`} value={totalAssets} />
                </span>
                <span className={styles.donutCenterLabel}>Total aset</span>
              </>
            )}
          </div>
        </div>

        <ul className={styles.legendList}>
          {donutItems.map((item) => {
            const isActive = hoveredKey === item.key;
            const isDimmed = hoveredKey !== null && !isActive;

            return (
              <li
                key={item.key}
                tabIndex={0}
                className={[
                  styles.legendRow,
                  isActive ? styles.legendRowActive : "",
                  isDimmed ? styles.dimmed : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onMouseEnter={(e) => {
                  setHoveredKey(item.key);
                  showTooltipAtPointer(item, e.clientX, e.clientY);
                }}
                onMouseMove={(e) => placeTooltip(e.clientX, e.clientY)}
                onMouseLeave={() => {
                  setHoveredKey(null);
                  hideTooltip();
                }}
                onFocus={(e) => {
                  setHoveredKey(item.key);
                  showTooltipAtElement(item, e.currentTarget);
                }}
                onBlur={() => {
                  setHoveredKey(null);
                  hideTooltip();
                }}
              >
                <span
                  className={styles.legendSwatch}
                  style={{ backgroundColor: item.color }}
                />
                <span className={styles.legendName}>{item.label}</span>
                <strong className={styles.legendCount}>
                  {numberFmt.format(item.value)}
                </strong>
                <span className={styles.legendPct}>
                  {formatPct(item.value, totalAssets)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  const renderBarChart = () => {
    if (!stageItems.length) {
      return <Empty description="Belum ada data aset" />;
    }

    const maxVal = Math.max(...stageItems.map((item) => item.value), 1);

    if (stageItems.length > 6) {
      return (
        <div className={styles.hbarScroll}>
          {stageItems.map((item, idx) => {
            const isActive = hoveredKey === item.key;
            const isDimmed = hoveredKey !== null && !isActive;
            const barStyle = {
              width: `${(item.value / maxVal) * 100}%`,
              backgroundColor: item.color,
              "--bar-i": idx,
            } as CSSProperties;

            return (
              <div
                key={item.key}
                tabIndex={0}
                className={[
                  styles.hbarRow,
                  isActive ? styles.hbarRowActive : "",
                  isDimmed ? styles.dimmed : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onMouseEnter={(e) => {
                  setHoveredKey(item.key);
                  showTooltipAtPointer(item, e.clientX, e.clientY);
                }}
                onMouseMove={(e) => placeTooltip(e.clientX, e.clientY)}
                onMouseLeave={() => {
                  setHoveredKey(null);
                  hideTooltip();
                }}
                onFocus={(e) => {
                  setHoveredKey(item.key);
                  showTooltipAtElement(item, e.currentTarget);
                }}
                onBlur={() => {
                  setHoveredKey(null);
                  hideTooltip();
                }}
              >
                <span className={styles.hbarLabel}>
                  <span
                    className={styles.legendSwatch}
                    style={{ backgroundColor: item.color }}
                  />
                  <span className={styles.hbarLabelText}>{item.label}</span>
                </span>
                <span className={styles.hbarTrack}>
                  <span
                    className={`${styles.hbarFill} ${styles.barGrowX}`}
                    style={barStyle}
                  />
                </span>
                <span className={styles.hbarMetrics}>
                  <span className={styles.hbarVal}>
                    {numberFmt.format(item.value)}
                  </span>
                  <span className={styles.hbarPct}>
                    {formatPct(item.value, totalAssets)}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      );
    }

    const w = 520;
    const h = 264;
    const pad = { top: 28, right: 16, bottom: 40, left: 40 };
    const innerW = w - pad.left - pad.right;
    const innerH = h - pad.top - pad.bottom;
    const step = maxVal <= 10 ? 2 : maxVal <= 50 ? 10 : 20;
    const niceMax = Math.max(step, Math.ceil(maxVal / step) * step);
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(niceMax * t));
    const slotW = innerW / stageItems.length;
    const barW = Math.min(54, slotW * 0.54);

    return (
      <div className={styles.vchartWrap}>
        <svg
          className={styles.vchartSvg}
          viewBox={`0 0 ${w} ${h}`}
          role="img"
          aria-label={`Grafik batang ${DIMENSION_META[activeDim].title}`}
        >
          {ticks.map((tick) => {
            const y = pad.top + innerH - (tick / niceMax) * innerH;
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={w - pad.right}
                  y2={y}
                  stroke="#e1e5eb"
                  strokeDasharray={tick === 0 ? undefined : "3 4"}
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#53627a"
                  fontSize={11}
                >
                  {numberFmt.format(tick)}
                </text>
              </g>
            );
          })}

          {stageItems.map((item, idx) => {
            const cx = pad.left + slotW * idx + slotW / 2;
            const barH = (item.value / niceMax) * innerH;
            const x = cx - barW / 2;
            const y = pad.top + innerH - barH;
            const isActive = hoveredKey === item.key;
            const isDimmed = hoveredKey !== null && !isActive;

            return (
              <g
                key={item.key}
                tabIndex={0}
                role="graphics-symbol"
                aria-label={`${item.label}: ${numberFmt.format(item.value)} aset (${formatPct(item.value, totalAssets)})`}
                className={[
                  styles.vbarGroup,
                  isActive ? styles.vbarGroupActive : "",
                  isDimmed ? styles.dimmed : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onMouseEnter={(e) => {
                  setHoveredKey(item.key);
                  showTooltipAtPointer(item, e.clientX, e.clientY);
                }}
                onMouseMove={(e) => placeTooltip(e.clientX, e.clientY)}
                onMouseLeave={() => {
                  setHoveredKey(null);
                  hideTooltip();
                }}
                onFocus={(e) => {
                  setHoveredKey(item.key);
                  showTooltipAtElement(item, e.currentTarget);
                }}
                onBlur={() => {
                  setHoveredKey(null);
                  hideTooltip();
                }}
              >
                <rect
                  className={styles.vbarGuide}
                  x={pad.left + slotW * idx + 6}
                  y={pad.top}
                  width={Math.max(0, slotW - 12)}
                  height={innerH}
                  rx={8}
                />
                <rect
                  className={`${styles.vbarRect} ${styles.barGrowY}`}
                  style={{ "--bar-i": idx } as CSSProperties}
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={6}
                  fill={item.color}
                />
                <text
                  x={cx}
                  y={y - 8}
                  textAnchor="middle"
                  fill="#192945"
                  fontSize={12.5}
                  fontWeight={600}
                >
                  {numberFmt.format(item.value)}
                </text>
                <text
                  x={cx}
                  y={h - 14}
                  textAnchor="middle"
                  fill="#53627a"
                  fontSize={12}
                  fontWeight={500}
                >
                  {truncateLabel(item.shortLabel, 14)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <div className={styles.root}>
      <div className={`${styles.heading} ${styles.cardEnter}`} style={{ "--stagger": 0 } as CSSProperties}>
        <div className={styles.headingLeft}>
          <h1>Dashboard</h1>
          <p className={styles.subtitle}>
            Eksplorasi status, kondisi, dan sebaran inventaris aset
          </p>
        </div>
        <div className={styles.headingRight}>
          <span className={styles.metaPill}>
            {charts.branches.length} cabang · {charts.categories.length} kategori ·{" "}
            {numberFmt.format(totalAssets)} aset
          </span>
          {permissions.canViewReports && (
            <Button href="/reports/assets" icon={<FileTextIcon size={18} />}>
              Laporan
            </Button>
          )}
          {permissions.canScan && (
            <Button href="/qr/scan" icon={<QrCodeIcon size={18} />}>
              Pindai QR
            </Button>
          )}
          {permissions.canCreateAsset && (
            <Button
              type="primary"
              href="/assets/create"
              icon={<PlusIcon size={18} />}
            >
              Tambah aset
            </Button>
          )}
        </div>
      </div>

      <div className={styles.heroGrid}>
        <div className={styles.kpiStack}>
          <div
            className={`${styles.heroKpi} ${styles.cardEnter}`}
            style={{ "--stagger": 1 } as CSSProperties}
          >
            <div className={styles.heroKpiTop}>
              <span className={styles.heroLabel}>Total aset</span>
              <span className={styles.heroPill}>
                {formatPct(summary.inUseAssets, totalAssets)} aktif
              </span>
            </div>
            <div className={styles.heroValue}>
              <SlidingNumber value={totalAssets} />
            </div>
            <div className={styles.heroDivider}>
              <div>
                Siap pakai dan aktif
                <strong>{numberFmt.format(healthyCount)} unit</strong>
              </div>
              <div>
                Rasio operasional
                <strong>{formatPct(healthyCount, totalAssets)}</strong>
              </div>
            </div>
          </div>

          <div
            className={`${styles.miniKpi} ${styles.cardEnter}`}
            style={{ "--stagger": 2 } as CSSProperties}
          >
            <div className={styles.miniKpiLeft}>
              <span
                className={styles.statusDot}
                style={{ backgroundColor: "#4688bd" }}
                aria-hidden="true"
              />
              <div>
                <div className={styles.miniKpiTitle}>Digunakan</div>
                <div className={styles.miniKpiSub}>Aktif di unit dan karyawan</div>
              </div>
            </div>
            <div className={styles.miniKpiRight}>
              <div className={styles.miniKpiVal}>
                <SlidingNumber value={summary.inUseAssets} />
              </div>
              <div className={styles.miniKpiShare}>
                {formatPct(summary.inUseAssets, totalAssets)}
              </div>
            </div>
          </div>

          <div
            className={`${styles.miniKpi} ${styles.cardEnter}`}
            style={{ "--stagger": 3 } as CSSProperties}
          >
            <div className={styles.miniKpiLeft}>
              <span
                className={styles.statusDot}
                style={{ backgroundColor: "#14714f" }}
                aria-hidden="true"
              />
              <div>
                <div className={styles.miniKpiTitle}>Tersedia</div>
                <div className={styles.miniKpiSub}>Siap dialokasikan</div>
              </div>
            </div>
            <div className={styles.miniKpiRight}>
              <div className={styles.miniKpiVal}>
                <SlidingNumber value={summary.available} />
              </div>
              <div className={styles.miniKpiShare}>
                {formatPct(summary.available, totalAssets)}
              </div>
            </div>
          </div>

          <div
            className={`${styles.miniKpi} ${styles.cardEnter}`}
            style={{ "--stagger": 4 } as CSSProperties}
          >
            <div className={styles.miniKpiLeft}>
              <span
                className={styles.statusDot}
                style={{ backgroundColor: "#905309" }}
                aria-hidden="true"
              />
              <div>
                <div className={styles.miniKpiTitle}>Perlu perhatian</div>
                <div className={styles.miniKpiSub}>
                  {summary.warningBreakdown.maintenance} perawatan ·{" "}
                  {summary.warningBreakdown.broken} rusak ·{" "}
                  {summary.warningBreakdown.lost} hilang
                </div>
              </div>
            </div>
            <div className={styles.miniKpiRight}>
              <div className={styles.miniKpiVal}>
                <SlidingNumber value={summary.warnings} />
              </div>
              <div className={styles.miniKpiShare}>
                {formatPct(summary.warnings, totalAssets)}
              </div>
            </div>
          </div>
        </div>

        <section
          className={`${styles.stageCard} ${styles.cardEnter}`}
          style={{ "--stagger": 2 } as CSSProperties}
          aria-label="Grafik analitik utama"
        >
          <div>
            <div className={styles.stageToolbar}>
              <div>
                <h2 className={styles.stageTitle}>
                  {DIMENSION_META[activeDim].title}
                </h2>
                <p className={styles.stageSub}>
                  {DIMENSION_META[activeDim].subtitle}
                </p>
              </div>
              <div className={styles.stageControls}>
                <GlidingSegmented
                  label="Pilih dimensi grafik"
                  options={DIMENSION_OPTIONS}
                  value={activeDim}
                  onChange={handleDimChange}
                />
                <GlidingSegmented
                  label="Pilih tipe grafik"
                  options={CHART_TYPE_OPTIONS}
                  value={chartType}
                  onChange={handleChartTypeChange}
                />
              </div>
            </div>

            <div
              key={`${activeDim}-${chartType}`}
              className={`${styles.stageBody} ${styles.stageSwap}`}
            >
              {chartType === "donut" ? renderDonut() : renderBarChart()}
            </div>
          </div>

          {inspectorItem && (
            <div className={styles.stageInspector}>
              <div className={styles.inspectorMain}>
                <span
                  className={styles.legendSwatch}
                  style={{ backgroundColor: inspectorItem.color }}
                />
                <div>
                  <div className={styles.inspectorLabel}>
                    {activeStageItem ? "Sedang disorot" : "Porsi terbesar"}:{" "}
                    {inspectorItem.label}
                  </div>
                  <div className={styles.inspectorSub}>{inspectorItem.note}</div>
                </div>
              </div>
              <div className={styles.inspectorMetrics}>
                <div className={styles.inspectorBar}>
                  <div
                    className={styles.inspectorBarFill}
                    style={{
                      width: `${totalAssets > 0 ? (inspectorItem.value / totalAssets) * 100 : 0}%`,
                      backgroundColor: inspectorItem.color,
                    }}
                  />
                </div>
                <span className={styles.inspectorNum}>
                  {numberFmt.format(inspectorItem.value)} (
                  {formatPct(inspectorItem.value, totalAssets)})
                </span>
              </div>
            </div>
          )}

          <table className={styles.sr}>
            <caption>{DIMENSION_META[activeDim].title}</caption>
            <tbody>
              {stageItems.map((item) => (
                <tr key={item.key}>
                  <th>{item.label}</th>
                  <td>{item.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <div className={styles.secondaryGrid}>
        {secondaryDims.map((dim, cardIdx) => {
          const allItems = dimensions[dim];
          const topItems = allItems.slice(0, 5);
          const remaining = allItems.length - topItems.length;
          const maxVal = Math.max(...topItems.map((i) => i.value), 1);

          return (
            <section
              key={dim}
              className={`${styles.secondaryCard} ${styles.cardEnter}`}
              style={{ "--stagger": cardIdx + 4 } as CSSProperties}
              aria-label={DIMENSION_META[dim].title}
            >
              <div className={styles.secondaryHead}>
                <h3 className={styles.secondaryTitle}>
                  {DIMENSION_META[dim].title}
                </h3>
                <button
                  type="button"
                  className={styles.promoteBtn}
                  onClick={() => handleDimChange(dim)}
                >
                  Fokuskan
                  <ArrowUpRightIcon size={14} aria-hidden="true" />
                </button>
              </div>

              {topItems.length === 0 ? (
                <Empty description="Belum ada data" />
              ) : (
                <div className={styles.miniBarList}>
                  {topItems.map((item, idx) => {
                    const barStyle = {
                      width: `${(item.value / maxVal) * 100}%`,
                      backgroundColor: item.color,
                      "--bar-i": idx,
                    } as CSSProperties;

                    return (
                      <div
                        key={item.key}
                        tabIndex={0}
                        className={styles.miniBarRow}
                        onMouseEnter={(e) =>
                          showTooltipAtPointer(item, e.clientX, e.clientY)
                        }
                        onMouseMove={(e) => placeTooltip(e.clientX, e.clientY)}
                        onMouseLeave={hideTooltip}
                        onFocus={(e) =>
                          showTooltipAtElement(item, e.currentTarget)
                        }
                        onBlur={hideTooltip}
                      >
                        <div className={styles.miniBarTop}>
                          <span className={styles.miniBarName}>
                            <span
                              className={styles.legendSwatch}
                              style={{
                                backgroundColor: item.color,
                                width: 8,
                                height: 8,
                              }}
                            />
                            {item.shortLabel}
                          </span>
                          <span className={styles.miniBarVal}>
                            {numberFmt.format(item.value)}
                            <span>{formatPct(item.value, totalAssets)}</span>
                          </span>
                        </div>
                        <div className={styles.miniBarTrack}>
                          <div
                            className={`${styles.miniBarFill} ${styles.barGrowX}`}
                            style={barStyle}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {remaining > 0 && (
                    <span className={styles.moreNote}>
                      +{remaining} lainnya
                    </span>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div
        ref={tooltipRef}
        role="tooltip"
        aria-hidden={tooltipItem === null}
        className={[
          styles.tooltip,
          tooltipItem !== null ? styles.tooltipVisible : "",
          tooltipGliding ? styles.tooltipGliding : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {tooltipItem && (
          <>
            <div className={styles.ttHead}>
              <span
                className={styles.ttDot}
                style={{ backgroundColor: tooltipItem.color }}
              />
              <span>{tooltipItem.label}</span>
            </div>
            <div className={styles.ttMetrics}>
              <span className={styles.ttValue}>
                {numberFmt.format(tooltipItem.value)} aset
              </span>
              <span className={styles.ttShare}>
                {formatPct(tooltipItem.value, totalAssets)}
              </span>
            </div>
            <div className={styles.ttNote}>{tooltipItem.note}</div>
          </>
        )}
      </div>
    </div>
  );
}
