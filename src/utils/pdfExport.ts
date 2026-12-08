import {jsPDF} from 'jspdf';
import type {DayEntry, Trip} from '../types/calendar';
import type {AutoSummaryItem, AutoTripSummaryData, DayStayInfo} from './calendarUtils';
import {
  DEFAULT_BRL_PER_EUR,
  TRANSPORT_CATEGORY_LABELS,
  buildTripAutoSummary,
  computeTransportTiming,
  eurToBrl,
  formatDayMonthSpanish,
  formatEuros,
  formatEurosStrict,
  formatReaisStrict,
  formatRoutePair,
  formatTripDuration,
  getAutoDayQuickTitle,
  getCategoryBreakdown,
  getDayStaysMap,
} from './calendarUtils';

export interface TravelAgencyPdfOptions {
  days: Record<string, DayEntry>;
  trips: Trip[];
  activeTrip?: Trip | null;
  peopleCount: number;
  budget?: number;
  brlPerEur?: number;
  showBrl?: boolean;
}

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_X = 14;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 182 mm
const FOOTER_Y = 285;
const MAX_CONTENT_Y = 276;

const PALETTE = {
  navy: [15, 23, 42] as const,
  navySoft: [30, 41, 59] as const,
  cobalt: [29, 78, 216] as const,
  gold: [217, 119, 6] as const,
  goldLight: [252, 211, 77] as const,
  skySoft: [239, 246, 255] as const,
  slateBg: [248, 250, 252] as const,
  border: [203, 213, 225] as const,
  borderLight: [226, 232, 240] as const,
  textDark: [15, 23, 42] as const,
  textMuted: [71, 85, 105] as const,
  textLight: [100, 116, 139] as const,
  emerald: [5, 150, 105] as const,
  white: [255, 255, 255] as const,
};

/**
 * Sanitizes strings so jsPDF built-in Helvetica (WinAnsi) renders cleanly
 * without broken glyphs for arrows, non-breaking spaces, or unsupported Unicode.
 */
function pdfText(value: string): string {
  return value
    .replace(/[\u00A0\u202F\u2009]/g, ' ')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/…/g, '...')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[•·]/g, '·')
    .replace(/[^\x20-\x7E\xA0-\xFF€–—«»]/g, '');
}

function pdfEuros(amount: number): string {
  return pdfText(formatEurosStrict(amount));
}

function slugifyFilename(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'dossier-viaje'
  );
}

export interface BuiltTravelAgencyPdf {
  doc: jsPDF;
  bytes: Uint8Array;
  filename: string;
  pageCount: number;
  title: string;
}

export function buildTravelAgencyPdf(options: TravelAgencyPdfOptions): BuiltTravelAgencyPdf {
  const {
    days,
    trips,
    activeTrip = null,
    peopleCount,
    budget = 0,
    brlPerEur: rawBrlPerEur,
    showBrl = true,
  } = options;
  const brlPerEur =
    typeof rawBrlPerEur === 'number' && Number.isFinite(rawBrlPerEur) && rawBrlPerEur > 0
      ? rawBrlPerEur
      : DEFAULT_BRL_PER_EUR;
  const pdfReais = (eurAmount: number): string =>
    pdfText(formatReaisStrict(eurToBrl(eurAmount, brlPerEur)));
  const pdfDual = (eurAmount: number): string =>
    showBrl ? `${pdfEuros(eurAmount)} (${pdfReais(eurAmount)})` : pdfEuros(eurAmount);
  const effectivePeople = Math.max(
    1,
    Math.floor(activeTrip?.peopleCount ?? peopleCount),
    activeTrip?.travelers?.length ?? 0,
  );

  const summary: AutoTripSummaryData = activeTrip
    ? buildTripAutoSummary(days, {
        title: activeTrip.name,
        startDate: activeTrip.startDate,
        endDate: activeTrip.endDate,
        peopleCount: effectivePeople,
        baseTravelers: activeTrip.travelers,
        trips,
      })
    : buildTripAutoSummary(days, {
        title: 'Itinerario y Presupuesto de Viaje 2026-2027',
        peopleCount: effectivePeople,
        trips,
      });

  const dayStaysMap: Record<string, DayStayInfo> = getDayStaysMap(days, trips);

  // Compute scoped days for category breakdown
  const scopedDays: Record<string, DayEntry> = {};
  for (const [k, entry] of Object.entries(days)) {
    if (activeTrip && (k < activeTrip.startDate || k > activeTrip.endDate)) continue;
    scopedDays[k] = entry;
  }
  const categoryBreakdown = getCategoryBreakdown(scopedDays).filter((c) => c.total > 0);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const headerTitle = pdfText(summary.title);
  const generatedLabel = pdfText(
    new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date()),
  );

  let y = 0;

  const drawContinuationHeader = () => {
    doc.setFillColor(...PALETTE.navy);
    doc.rect(0, 0, PAGE_W, 13, 'F');
    doc.setFillColor(...PALETTE.gold);
    doc.rect(0, 13, PAGE_W, 0.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...PALETTE.white);
    doc.text(headerTitle, MARGIN_X, 8.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...PALETTE.goldLight);
    doc.text('DOSSIER DE VIAJE · ITINERARIO Y PRESUPUESTO', PAGE_W - MARGIN_X, 8.5, {
      align: 'right',
    });

    y = 21;
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > MAX_CONTENT_Y) {
      doc.addPage();
      drawContinuationHeader();
    }
  };

  const drawSectionHeading = (title: string, subtitle?: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...PALETTE.navy);
    doc.text(pdfText(title.toUpperCase()), MARGIN_X, y);

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...PALETTE.textLight);
      doc.text(pdfText(subtitle), PAGE_W - MARGIN_X, y, {align: 'right'});
    }

    y += 2;
    doc.setDrawColor(...PALETTE.cobalt);
    doc.setLineWidth(0.45);
    doc.line(MARGIN_X, y, MARGIN_X + 26, y);
    doc.setDrawColor(...PALETTE.borderLight);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X + 26, y, PAGE_W - MARGIN_X, y);
    y += 5;
  };

  // ==================== PAGE 1 AGENCY HEADER BANNER ====================
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  const titleLines = doc.splitTextToSize(headerTitle, 122) as string[];
  const extraTitleHeight = Math.max(0, titleLines.length - 1) * 6.5;
  const bannerHeight = 36 + extraTitleHeight;

  doc.setFillColor(...PALETTE.navy);
  doc.rect(0, 0, PAGE_W, bannerHeight, 'F');
  doc.setFillColor(...PALETTE.gold);
  doc.rect(0, bannerHeight, PAGE_W, 1.3, 'F');

  // Top label
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...PALETTE.goldLight);
  doc.text('DOSSIER DE VIAJE · ITINERARIO Y PRESUPUESTO', MARGIN_X, 11);

  // Main Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  doc.setTextColor(...PALETTE.white);
  doc.text(titleLines, MARGIN_X, 19.5);

  // Subtitle (dates & travelers)
  const subParts: string[] = [];
  if (summary.dateRangeLabel) subParts.push(summary.dateRangeLabel);
  if (summary.hasVariablePeopleCount) {
    subParts.push(`${summary.minPeopleCount}-${summary.maxPeopleCount} viajeros`);
  } else {
    subParts.push(
      `${effectivePeople} ${effectivePeople === 1 ? 'viajero' : 'viajeros'}`,
    );
  }
  if (activeTrip) {
    subParts.push(formatTripDuration(activeTrip.startDate, activeTrip.endDate));
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(pdfText(subParts.join('  ·  ')), MARGIN_X, 27.5 + extraTitleHeight);

  // Right Agency Reference Column
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...PALETTE.white);
  doc.text('AGENCIA DE VIAJES PERSONAL', PAGE_W - MARGIN_X, 11, {align: 'right'});

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(203, 213, 225);
  doc.text(`Fecha de emisión: ${generatedLabel}`, PAGE_W - MARGIN_X, 17, {align: 'right'});
  doc.text(
    showBrl
      ? pdfText(`Moneda: EUR / BRL (1 € = ${brlPerEur.toFixed(2).replace('.', ',')} R$)`)
      : 'Moneda: Euro (EUR)',
    PAGE_W - MARGIN_X,
    22,
    {align: 'right'},
  );
  if (budget > 0 && !activeTrip) {
    doc.text(pdfText(`Presupuesto: ${pdfDual(budget)}`), PAGE_W - MARGIN_X, 27, {
      align: 'right',
    });
  }

  y = bannerHeight + 7;

  // ==================== EXECUTIVE KPI STRIP ====================
  const kpiHeight = showBrl ? 22 : 19;
  const kpiColW = CONTENT_W / 4;

  doc.setFillColor(...PALETTE.slateBg);
  doc.setDrawColor(...PALETTE.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, kpiHeight, 2, 2, 'FD');

  for (let i = 1; i < 4; i++) {
    const lx = MARGIN_X + kpiColW * i;
    doc.line(lx, y + 3, lx, y + kpiHeight - 3);
  }

  const durationText = activeTrip
    ? formatTripDuration(activeTrip.startDate, activeTrip.endDate)
    : `${summary.annotatedDaysCount} ${summary.annotatedDaysCount === 1 ? 'día' : 'días'}`;

  const kpi4Label =
    budget > 0 && !activeTrip
      ? budget - summary.totalSpent >= 0
        ? 'DISPONIBLE'
        : 'EXCEDIDO'
      : 'DESTINOS';

  const kpi4Value =
    budget > 0 && !activeTrip
      ? pdfEuros(Math.abs(budget - summary.totalSpent))
      : `${summary.destinationStays.length}`;

  const kpi4SubValue =
    showBrl && budget > 0 && !activeTrip
      ? pdfReais(Math.abs(budget - summary.totalSpent))
      : undefined;

  const travelersKpiVal = summary.hasVariablePeopleCount
    ? `${summary.minPeopleCount}-${summary.maxPeopleCount} personas`
    : `${effectivePeople} ${effectivePeople === 1 ? 'persona' : 'personas'}`;

  const kpis: Array<{
    label: string;
    value: string;
    subValue?: string;
    accent: boolean;
  }> = [
    {
      label: activeTrip ? 'DURACIÓN' : 'DÍAS ANOTADOS',
      value: pdfText(durationText),
      accent: false,
    },
    {
      label: 'VIAJEROS',
      value: travelersKpiVal,
      accent: false,
    },
    {
      label: 'TOTAL ESTIMADO',
      value: pdfEuros(summary.totalSpent),
      subValue: showBrl ? pdfReais(summary.totalSpent) : undefined,
      accent: true,
    },
    {
      label: kpi4Label,
      value: kpi4Value,
      subValue: kpi4SubValue,
      accent: false,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const cx = MARGIN_X + kpiColW * idx + 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...PALETTE.textLight);
    doc.text(kpi.label, cx, y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    if (kpi.accent) {
      doc.setTextColor(...PALETTE.cobalt);
    } else {
      doc.setTextColor(...PALETTE.textDark);
    }
    const valLines = doc.splitTextToSize(kpi.value, kpiColW - 7) as string[];
    doc.text(valLines[0] ?? '', cx, y + 13.5);

    if (kpi.subValue) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...PALETTE.emerald);
      doc.text(kpi.subValue, cx, y + 18.5);
    }
  });

  y += kpiHeight + 6;

  // ==================== TRAVELERS & LINKED ROUTE BOX ====================
  if (summary.allTravelers.length > 0) {
    const baseText =
      summary.baseTravelers.length > 0
        ? `Iniciales (${summary.baseTravelers.length}): ${summary.baseTravelers.join(', ')}`
        : summary.allTravelers.join(', ');
    const addedText =
      summary.addedTravelers.length > 0
        ? `  |  Se apuntan en ruta: ${summary.addedTravelers.join(', ')}`
        : '';
    const travelersLine = pdfText(`${baseText}${addedText}`);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    const travelerLines = doc.splitTextToSize(travelersLine, CONTENT_W - 10) as string[];
    const travBoxH = 8.5 + travelerLines.length * 4.1;

    ensureSpace(travBoxH + 3.5);
    doc.setFillColor(...PALETTE.slateBg);
    doc.setDrawColor(...PALETTE.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, travBoxH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.1);
    doc.setTextColor(...PALETTE.navySoft);
    doc.text('VIAJANTES DEL VIAJE', MARGIN_X + 4, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(...PALETTE.textDark);
    doc.text(travelerLines, MARGIN_X + 4, y + 9.6);

    y += travBoxH + 4.5;
  }

  if (summary.routeStops.length > 0) {
    const routeString = pdfText(summary.routeStops.join('  ->  '));
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    const routeLines = doc.splitTextToSize(routeString, CONTENT_W - 10) as string[];
    const routeBoxH = 9 + routeLines.length * 4.3;

    ensureSpace(routeBoxH + 4);
    doc.setFillColor(...PALETTE.skySoft);
    doc.setDrawColor(191, 219, 254);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, routeBoxH, 1.5, 1.5, 'FD');

    doc.setFillColor(...PALETTE.cobalt);
    doc.rect(MARGIN_X, y, 1.4, routeBoxH, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...PALETTE.cobalt);
    doc.text('ITINERARIO ENLAZADO', MARGIN_X + 4.5, y + 5.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(...PALETTE.textDark);
    doc.text(routeLines, MARGIN_X + 4.5, y + 10.2);

    y += routeBoxH + 6;
  }

  // ==================== 1. STAYS PER DESTINATION ====================
  if (summary.destinationStays.length > 0) {
    drawSectionHeading(
      'Estancias y días por destino',
      `${summary.destinationStays.length} ${summary.destinationStays.length === 1 ? 'parada' : 'paradas'}`,
    );

    const drawStaysHeader = () => {
      doc.setFillColor(...PALETTE.navySoft);
      doc.rect(MARGIN_X, y, CONTENT_W, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...PALETTE.white);
      doc.text('Destino', MARGIN_X + 3, y + 4.8);
      doc.text('Fechas', MARGIN_X + 58, y + 4.8);
      doc.text('Días', MARGIN_X + 114, y + 4.8, {align: 'right'});
      doc.text('Noches', MARGIN_X + 132, y + 4.8, {align: 'right'});
      doc.text('Importe', PAGE_W - MARGIN_X - 3, y + 4.8, {align: 'right'});
      y += 7;
    };

    drawStaysHeader();

    summary.destinationStays.forEach((stay, idx) => {
      const rowH = 7.5;
      if (y + rowH > MAX_CONTENT_Y) {
        doc.addPage();
        drawContinuationHeader();
        drawStaysHeader();
      }

      if (idx % 2 === 1) {
        doc.setFillColor(...PALETTE.slateBg);
        doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
      }
      doc.setDrawColor(...PALETTE.borderLight);
      doc.setLineWidth(0.2);
      doc.line(MARGIN_X, y + rowH, PAGE_W - MARGIN_X, y + rowH);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...PALETTE.textDark);
      const placeLines = doc.splitTextToSize(pdfText(stay.place), 52) as string[];
      doc.text(placeLines[0] ?? '', MARGIN_X + 3, y + 5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...PALETTE.textMuted);
      doc.text(pdfText(stay.dateRangeLabel), MARGIN_X + 58, y + 5);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...PALETTE.textDark);
      doc.text(String(stay.days), MARGIN_X + 114, y + 5, {align: 'right'});
      doc.text(String(stay.nights), MARGIN_X + 132, y + 5, {align: 'right'});

      if (stay.totalSpent > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.3);
        doc.setTextColor(...PALETTE.textDark);
        doc.text(pdfEuros(stay.totalSpent), PAGE_W - MARGIN_X - 3, y + 5, {
          align: 'right',
        });
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...PALETTE.textLight);
        doc.text('-', PAGE_W - MARGIN_X - 3, y + 5, {align: 'right'});
      }

      y += rowH;
    });

    y += 7;
  }

  // ==================== 1B. EXPENSES SEPARATED BY PLACE ====================
  if (summary.siteGroups.length > 0) {
    drawSectionHeading(
      'Gastos separados por lugar',
      `${summary.siteGroups.length} ${summary.siteGroups.length === 1 ? 'lugar' : 'lugares'}`,
    );

    summary.siteGroups.forEach((site) => {
      const durText =
        site.spanDays > 1
          ? `${site.spanDays} días · ${site.nights === 1 ? '1 noche' : `${site.nights} noches`}`
          : `${site.daysCount} ${site.daysCount === 1 ? 'día' : 'días'}`;

      const drawPlaceBanner = () => {
        doc.setFillColor(...PALETTE.skySoft);
        doc.setDrawColor(...PALETTE.border);
        doc.setLineWidth(0.25);
        doc.rect(MARGIN_X, y, CONTENT_W, 10, 'FD');

        doc.setFillColor(...PALETTE.cobalt);
        doc.rect(MARGIN_X, y, 2, 10, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...PALETTE.navy);
        const placeTitleLines = doc.splitTextToSize(pdfText(site.siteLabel), 110) as string[];
        doc.text(placeTitleLines[0] ?? '', MARGIN_X + 4.5, y + 4.5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.3);
        doc.setTextColor(...PALETTE.textMuted);
        doc.text(pdfText(`${site.dateRangeLabel} · ${durText}`), MARGIN_X + 4.5, y + 8.5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...PALETTE.cobalt);
        doc.text(pdfEuros(site.totalSpent), PAGE_W - MARGIN_X - 3, showBrl ? y + 4.8 : y + 6.3, {
          align: 'right',
        });
        if (showBrl) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.3);
          doc.setTextColor(...PALETTE.emerald);
          doc.text(pdfReais(site.totalSpent), PAGE_W - MARGIN_X - 3, y + 8.6, {
            align: 'right',
          });
        }

        y += 10;
      };

      const drawPlaceColumnsHeader = () => {
        doc.setFillColor(...PALETTE.navySoft);
        doc.rect(MARGIN_X, y, CONTENT_W, 6.2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(...PALETTE.white);
        doc.text('Fecha', MARGIN_X + 3, y + 4.2);
        doc.text('Categoría', MARGIN_X + 36, y + 4.2);
        doc.text('Concepto y detalle', MARGIN_X + 66, y + 4.2);
        doc.text('Importe', PAGE_W - MARGIN_X - 3, y + 4.2, {align: 'right'});
        y += 6.2;
      };

      ensureSpace(site.items.length > 0 ? 25 : 18);
      drawPlaceBanner();

      if (site.items.length === 0) {
        doc.setFillColor(...PALETTE.slateBg);
        doc.rect(MARGIN_X, y, CONTENT_W, 7, 'F');
        doc.setDrawColor(...PALETTE.borderLight);
        doc.setLineWidth(0.2);
        doc.line(MARGIN_X, y + 7, PAGE_W - MARGIN_X, y + 7);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.8);
        doc.setTextColor(...PALETTE.textLight);
        doc.text('Sin gastos apuntados en este lugar.', MARGIN_X + 4.5, y + 4.8);
        y += 10;
        return;
      }

      drawPlaceColumnsHeader();

      site.items.forEach((item, idx) => {
        const metaParts = [
          item.routeLabel &&
          item.routeLabel.includes('→') &&
          !item.routeLabel.startsWith('→')
            ? item.routeLabel
            : '',
          item.scheduleLabel ?? '',
          item.link ?? '',
        ].filter(Boolean);
        const detailText = pdfText(
          metaParts.length > 0
            ? `${item.description} (${metaParts.join(' · ')})`
            : item.description,
        );

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.6);
        const dateLines = doc.splitTextToSize(pdfText(item.dateLabel), 31) as string[];
        doc.setFontSize(7.7);
        const catLines = doc.splitTextToSize(pdfText(item.category), 28) as string[];
        doc.setFontSize(8);
        const descLines = doc.splitTextToSize(detailText, 88) as string[];

        const hasItemPrice = item.price !== null && item.price > 0;
        const maxLines = Math.max(dateLines.length, catLines.length, descLines.length, 1);
        const minPriceHeight = hasItemPrice && showBrl ? 10.2 : 7.2;
        const rowH = Math.max(minPriceHeight, maxLines * 3.9 + 3);

        if (y + rowH > MAX_CONTENT_Y) {
          doc.addPage();
          drawContinuationHeader();
          drawPlaceBanner();
          drawPlaceColumnsHeader();
        }

        if (idx % 2 === 1) {
          doc.setFillColor(...PALETTE.slateBg);
          doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
        }
        doc.setDrawColor(...PALETTE.borderLight);
        doc.setLineWidth(0.2);
        doc.line(MARGIN_X, y + rowH, PAGE_W - MARGIN_X, y + rowH);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...PALETTE.textMuted);
        doc.text(dateLines, MARGIN_X + 3, y + 4.5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.6);
        doc.setTextColor(...PALETTE.cobalt);
        doc.text(catLines, MARGIN_X + 36, y + 4.5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...PALETTE.textDark);
        doc.text(descLines, MARGIN_X + 66, y + 4.5);

        if (hasItemPrice && item.price !== null) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(...PALETTE.textDark);
          doc.text(pdfEuros(item.price), PAGE_W - MARGIN_X - 3, y + 4.3, {
            align: 'right',
          });
          if (showBrl) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7);
            doc.setTextColor(...PALETTE.emerald);
            doc.text(pdfReais(item.price), PAGE_W - MARGIN_X - 3, y + 8.1, {
              align: 'right',
            });
          }
        } else {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.8);
          doc.setTextColor(...PALETTE.textLight);
          doc.text('-', PAGE_W - MARGIN_X - 3, y + 4.5, {align: 'right'});
        }

        y += rowH;
      });

      // Subtotal footer for this place
      ensureSpace(9);
      doc.setFillColor(...PALETTE.slateBg);
      doc.rect(MARGIN_X, y, CONTENT_W, 6.8, 'F');
      doc.setDrawColor(...PALETTE.border);
      doc.setLineWidth(0.25);
      doc.line(MARGIN_X, y + 6.8, PAGE_W - MARGIN_X, y + 6.8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(...PALETTE.textMuted);
      doc.text(pdfText(`Subtotal ${site.siteLabel}`), MARGIN_X + 3, y + 4.6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...PALETTE.cobalt);
      doc.text(pdfDual(site.totalSpent), PAGE_W - MARGIN_X - 3, y + 4.6, {
        align: 'right',
      });

      y += 10.5;
    });
  }

  // ==================== 2. ACCOMMODATIONS ====================
  if (summary.hotels.length > 0) {
    drawSectionHeading(
      'Alojamientos',
      `${summary.hotels.length} ${summary.hotels.length === 1 ? 'estancia' : 'estancias'}`,
    );

    const drawHotelHeader = () => {
      doc.setFillColor(...PALETTE.navySoft);
      doc.rect(MARGIN_X, y, CONTENT_W, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...PALETTE.white);
      doc.text('Fechas', MARGIN_X + 3, y + 4.8);
      doc.text('Alojamiento y ubicación', MARGIN_X + 47, y + 4.8);
      doc.text('Noches', MARGIN_X + 136, y + 4.8, {align: 'right'});
      doc.text('Importe', PAGE_W - MARGIN_X - 3, y + 4.8, {align: 'right'});
      y += 7;
    };

    drawHotelHeader();

    summary.hotels.forEach((h, idx) => {
      const hotelHeader = h.routeLabel ? `${h.description} (${h.routeLabel})` : h.description;
      const descText = pdfText(h.link ? `${hotelHeader} — ${h.link}` : hotelHeader);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      const descLines = doc.splitTextToSize(descText, 76) as string[];
      const rowH = Math.max(8, descLines.length * 4.2 + 3.5);

      if (y + rowH > MAX_CONTENT_Y) {
        doc.addPage();
        drawContinuationHeader();
        drawHotelHeader();
      }

      if (idx % 2 === 1) {
        doc.setFillColor(...PALETTE.slateBg);
        doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
      }
      doc.setDrawColor(...PALETTE.borderLight);
      doc.setLineWidth(0.2);
      doc.line(MARGIN_X, y + rowH, PAGE_W - MARGIN_X, y + rowH);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(...PALETTE.textMuted);
      const dateLines = doc.splitTextToSize(pdfText(h.dateRangeLabel), 41) as string[];
      doc.text(dateLines, MARGIN_X + 3, y + 4.8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.3);
      doc.setTextColor(...PALETTE.textDark);
      doc.text(descLines, MARGIN_X + 47, y + 4.8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...PALETTE.textDark);
      doc.text(String(h.nights), MARGIN_X + 136, y + 4.8, {align: 'right'});

      if (h.totalPrice !== null && h.totalPrice > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.3);
        doc.text(pdfEuros(h.totalPrice), PAGE_W - MARGIN_X - 3, y + 4.8, {align: 'right'});
      } else {
        doc.setTextColor(...PALETTE.textLight);
        doc.text('-', PAGE_W - MARGIN_X - 3, y + 4.8, {align: 'right'});
      }

      y += rowH;
    });

    y += 7;
  }

  // ==================== 3. SERVICES & EXPENSES BY SECTION ====================
  const serviceSections: Array<{title: string; items: AutoSummaryItem[]}> = [
    {title: 'Vuelos', items: summary.flights},
    {title: 'Coches, alquiler y gasolina', items: summary.cars},
    {title: 'Transporte público', items: summary.publicTransports},
    {title: 'Taxi, Uber y VTC', items: summary.taxis},
    {title: 'Comida y restauración', items: summary.foods},
    {title: 'Actividades y entradas', items: summary.activities},
    {title: 'Excursiones y diversión', items: summary.excursions},
    {title: 'Otros gastos', items: summary.others},
  ].filter((sec) => sec.items.length > 0);

  if (serviceSections.length > 0) {
    drawSectionHeading('Detalle de transporte, servicios y gastos');

    serviceSections.forEach((sec) => {
      const secTotal = sec.items.reduce((acc, item) => acc + (item.price ?? 0), 0);

      ensureSpace(14);
      doc.setFillColor(...PALETTE.skySoft);
      doc.rect(MARGIN_X, y, CONTENT_W, 6.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...PALETTE.cobalt);
      doc.text(pdfText(`${sec.title} (${sec.items.length})`), MARGIN_X + 3, y + 4.5);
      if (secTotal > 0) {
        doc.text(pdfEuros(secTotal), PAGE_W - MARGIN_X - 3, y + 4.5, {align: 'right'});
      }
      y += 6.5;

      sec.items.forEach((item, idx) => {
        const itemMeta = [item.routeLabel, item.scheduleLabel].filter(Boolean).join(' | ');
        const baseDetail = itemMeta ? `${item.description} [${itemMeta}]` : item.description;
        const detail = pdfText(item.link ? `${baseDetail} — ${item.link}` : baseDetail);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        const detailLines = doc.splitTextToSize(detail, 114) as string[];
        const rowH = Math.max(6.8, detailLines.length * 4 + 2.8);

        if (y + rowH > MAX_CONTENT_Y) {
          doc.addPage();
          drawContinuationHeader();
          doc.setFillColor(...PALETTE.skySoft);
          doc.rect(MARGIN_X, y, CONTENT_W, 6.5, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(...PALETTE.cobalt);
          doc.text(pdfText(`${sec.title} (cont.)`), MARGIN_X + 3, y + 4.5);
          y += 6.5;
        }

        if (idx % 2 === 1) {
          doc.setFillColor(...PALETTE.slateBg);
          doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
        }
        doc.setDrawColor(...PALETTE.borderLight);
        doc.setLineWidth(0.18);
        doc.line(MARGIN_X, y + rowH, PAGE_W - MARGIN_X, y + rowH);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        doc.setTextColor(...PALETTE.textMuted);
        doc.text(pdfText(item.dateLabel), MARGIN_X + 3, y + 4.5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...PALETTE.textDark);
        doc.text(detailLines, MARGIN_X + 30, y + 4.5);

        if (item.price !== null && item.price > 0) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.text(pdfEuros(item.price), PAGE_W - MARGIN_X - 3, y + 4.5, {
            align: 'right',
          });
        } else {
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(...PALETTE.textLight);
          doc.text('-', PAGE_W - MARGIN_X - 3, y + 4.5, {align: 'right'});
        }

        y += rowH;
      });

      y += 3.5;
    });

    y += 3;
  }

  // ==================== 4. DAY-BY-DAY EDITORIAL ITINERARY ====================
  if (summary.dayDigests.length > 0) {
    drawSectionHeading(
      'Itinerario detallado día a día',
      `${summary.dayDigests.length} ${summary.dayDigests.length === 1 ? 'jornada' : 'jornadas'}`,
    );

    summary.dayDigests.forEach((digest, idx) => {
      const entry = days[digest.dateKey];
      const stay = dayStaysMap[digest.dateKey];
      const autoTitle = getAutoDayQuickTitle(entry, stay);
      const displayTitle =
        digest.quickNote || (autoTitle && autoTitle !== digest.routeLabel ? autoTitle : '');

      const travelersLineText =
        digest.travelers.length > 0 || digest.peopleCount > 1
          ? `Viajantes (${digest.peopleCount}): ${
              digest.travelers.length > 0
                ? digest.travelers.join(', ')
                : `${digest.peopleCount} personas`
            }`
          : '';
      const travelersLines = travelersLineText
        ? (doc.splitTextToSize(pdfText(travelersLineText), CONTENT_W - 10) as string[])
        : [];

      const incomingLines = digest.incomingArrivals.flatMap((ev) => {
        const routePart = ev.from || ev.to ? ` [${ev.from || '?'} -> ${ev.to || '?'}]` : '';
        const descPart = ev.desc && ev.desc !== ev.categoryLabel ? `: ${ev.desc}` : '';
        const lineText = `Llega${ev.arrivalTime ? ` ${ev.arrivalTime}` : ''} · ${ev.categoryLabel}${descPart}${routePart} (sal. ${formatDayMonthSpanish(ev.departureDate)}${ev.departureTime ? ` ${ev.departureTime}` : ''})`;
        return doc.splitTextToSize(pdfText(lineText), CONTENT_W - 10) as string[];
      });

      const dailyItemsSummary: string[] = [];
      let dailyCardTotal = 0;

      if (entry) {
        const appendDailyItem = (
          label: string,
          desc: string,
          price: number | null,
          from?: string,
          to?: string,
          depTime?: string,
          arrDate?: string,
          arrTime?: string,
        ) => {
          const itemRoute = formatRoutePair(from, to);
          const timing = computeTransportTiming(entry.date, depTime, arrDate, arrTime);
          if (!desc.trim() && !itemRoute && !timing.scheduleLabel && (price === null || price === 0)) {
            return;
          }
          const baseText = desc.trim() ? `${label}: ${desc.trim()}` : label;
          const meta = [itemRoute, timing.scheduleLabel].filter(Boolean).join(' · ');
          const withMeta = meta ? `${baseText} [${meta}]` : baseText;
          dailyItemsSummary.push(
            price !== null && price > 0 ? `${withMeta} (${formatEuros(price)})` : withMeta,
          );
        };

        appendDailyItem(
          'Coche',
          entry.carDesc,
          entry.carPrice,
          entry.carFrom,
          entry.carTo,
          entry.carDepartureTime,
          entry.carArrivalDate,
          entry.carArrivalTime,
        );
        appendDailyItem(
          'Transp. público',
          entry.publicTransportDesc,
          entry.publicTransportPrice,
          entry.publicTransportFrom,
          entry.publicTransportTo,
          entry.publicTransportDepartureTime,
          entry.publicTransportArrivalDate,
          entry.publicTransportArrivalTime,
        );
        appendDailyItem(
          'Taxi/Uber',
          entry.transportDesc,
          entry.transportPrice,
          entry.transportFrom,
          entry.transportTo,
          entry.transportDepartureTime,
          entry.transportArrivalDate,
          entry.transportArrivalTime,
        );
        if (entry.extraTransports) {
          for (const leg of entry.extraTransports) {
            if (leg.category === 'flight') continue;
            appendDailyItem(
              TRANSPORT_CATEGORY_LABELS[leg.category],
              leg.desc,
              leg.price,
              leg.from,
              leg.to,
              leg.departureTime,
              leg.arrivalDate,
              leg.arrivalTime,
            );
          }
        }
        appendDailyItem('Comida', entry.foodDesc, entry.foodPrice, entry.foodFrom, entry.foodTo);
        appendDailyItem(
          'Actividades',
          entry.activitiesDesc,
          entry.activitiesPrice,
          entry.activitiesFrom,
          entry.activitiesTo,
        );
        appendDailyItem(
          'Excursiones y diversión',
          entry.excursionsDesc,
          entry.excursionsPrice,
          entry.excursionsFrom,
          entry.excursionsTo,
        );
        appendDailyItem('Otros', entry.otherDesc, entry.otherPrice, entry.otherFrom, entry.otherTo);

        const extraNonFlightTotal = (entry.extraTransports ?? [])
          .filter((leg) => leg.category !== 'flight')
          .reduce((acc, leg) => acc + (leg.price ?? 0), 0);
        dailyCardTotal =
          (entry.carPrice ?? 0) +
          (entry.publicTransportPrice ?? 0) +
          (entry.transportPrice ?? 0) +
          extraNonFlightTotal +
          (entry.foodPrice ?? 0) +
          (entry.activitiesPrice ?? 0) +
          (entry.excursionsPrice ?? 0) +
          (entry.otherPrice ?? 0);
      }

      const itemsLines = dailyItemsSummary.flatMap((line) =>
        doc.splitTextToSize(pdfText(`· ${line}`), CONTENT_W - 10) as string[],
      );
      const noteLines = digest.notes
        ? (doc.splitTextToSize(pdfText(`Nota: ${digest.notes}`), CONTENT_W - 10) as string[])
        : [];
      const titleLinesDay = displayTitle
        ? (doc.splitTextToSize(pdfText(displayTitle), CONTENT_W - 10) as string[])
        : [];

      const bodyHeight =
        (titleLinesDay.length > 0 ? titleLinesDay.length * 4.2 + 1.5 : 0) +
        (travelersLines.length > 0 ? travelersLines.length * 3.9 + 1.2 : 0) +
        (incomingLines.length > 0 ? incomingLines.length * 4 + 1.3 : 0) +
        (itemsLines.length > 0 ? itemsLines.length * 4.1 + 1.5 : 0) +
        (noteLines.length > 0 ? noteLines.length * 4 + 1.5 : 0);

      const cardH = Math.max(12, 8.5 + bodyHeight + 2);
      ensureSpace(cardH + 2.5);

      // Card container
      doc.setFillColor(...PALETTE.white);
      doc.setDrawColor(...PALETTE.border);
      doc.setLineWidth(0.22);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, cardH, 1.5, 1.5, 'FD');

      // Card top strip
      doc.setFillColor(...PALETTE.slateBg);
      doc.rect(MARGIN_X + 0.2, y + 0.2, CONTENT_W - 0.4, 7, 'F');
      doc.setDrawColor(...PALETTE.borderLight);
      doc.line(MARGIN_X, y + 7.2, PAGE_W - MARGIN_X, y + 7.2);

      // Day header text
      const dayHeader = `DÍA ${idx + 1} · ${digest.dateLabel.toUpperCase()}`;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...PALETTE.navy);
      doc.text(pdfText(dayHeader), MARGIN_X + 3.5, y + 4.9);

      const dayHeaderWidth = doc.getTextWidth(pdfText(dayHeader));
      const stayOrRoute = digest.routeLabel
        ? digest.routeLabel
        : stay
          ? `Permanencia en ${stay.place} (${stay.dayNumberInStay}/${stay.totalDaysInStay})`
          : '';
      if (stayOrRoute) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.8);
        doc.setTextColor(...PALETTE.cobalt);
        const routeAvailW = Math.max(30, CONTENT_W - dayHeaderWidth - 52);
        const truncated = doc.splitTextToSize(pdfText(`· ${stayOrRoute}`), routeAvailW) as string[];
        doc.text(truncated[0] ?? '', MARGIN_X + 5.5 + dayHeaderWidth, y + 4.9);
      }

      if (dailyCardTotal > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(...PALETTE.textDark);
        doc.text(pdfEuros(dailyCardTotal), PAGE_W - MARGIN_X - 3.5, y + 4.9, {align: 'right'});
      }

      let curY = y + 11.2;

      if (titleLinesDay.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.3);
        doc.setTextColor(...PALETTE.textDark);
        doc.text(titleLinesDay, MARGIN_X + 3.5, curY);
        curY += titleLinesDay.length * 4.2 + 1.5;
      }

      if (travelersLines.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...PALETTE.emerald);
        doc.text(travelersLines, MARGIN_X + 3.5, curY);
        curY += travelersLines.length * 3.9 + 1.2;
      }

      if (incomingLines.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.8);
        doc.setTextColor(...PALETTE.cobalt);
        doc.text(incomingLines, MARGIN_X + 3.5, curY);
        curY += incomingLines.length * 4 + 1.3;
      }

      if (itemsLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...PALETTE.textMuted);
        doc.text(itemsLines, MARGIN_X + 3.5, curY);
        curY += itemsLines.length * 4.1 + 1.5;
      }

      if (noteLines.length > 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.8);
        doc.setTextColor(...PALETTE.textLight);
        doc.text(noteLines, MARGIN_X + 3.5, curY);
      }

      y += cardH + 2.8;
    });

    y += 4;
  }

  // ==================== 5. FINANCIAL SUMMARY BOX ====================
  const financeRectH = Math.max(
    20,
    6.5 + categoryBreakdown.length * 5.8 + 7.5,
  );
  ensureSpace(financeRectH + 14);

  drawSectionHeading('Resumen económico final');

  doc.setFillColor(...PALETTE.slateBg);
  doc.setDrawColor(...PALETTE.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, financeRectH, 2, 2, 'FD');

  let fy = y + 6.5;

  categoryBreakdown.forEach((cat) => {
    const pct = summary.totalSpent > 0 ? Math.round((cat.total / summary.totalSpent) * 100) : 0;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(...PALETTE.textDark);
    doc.text(pdfText(cat.label), MARGIN_X + 4, fy);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...PALETTE.textLight);
    doc.text(`${pct}%`, PAGE_W - MARGIN_X - (showBrl ? 62 : 36), fy, {align: 'right'});

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(...PALETTE.textDark);
    doc.text(pdfDual(cat.total), PAGE_W - MARGIN_X - 4, fy, {align: 'right'});

    fy += 5.8;
  });

  // Divider before grand total
  doc.setDrawColor(...PALETTE.border);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_X + 3, fy - 2, PAGE_W - MARGIN_X - 3, fy - 2);
  fy += 3;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...PALETTE.navy);
  doc.text('COSTE TOTAL DEL VIAJE', MARGIN_X + 4, fy);
  doc.setTextColor(...PALETTE.cobalt);
  doc.text(pdfDual(summary.totalSpent), PAGE_W - MARGIN_X - 4, fy, {align: 'right'});

  // ==================== PAGE FOOTERS ====================
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setDrawColor(...PALETTE.borderLight);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X, FOOTER_Y - 4, PAGE_W - MARGIN_X, FOOTER_Y - 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...PALETTE.textLight);
    doc.text(
      'Calendario de Viajes 2026-2027 · Dossier de itinerario y presupuesto',
      MARGIN_X,
      FOOTER_Y,
    );
    doc.text(`Página ${p} de ${pageCount}`, PAGE_W - MARGIN_X, FOOTER_Y, {
      align: 'right',
    });
  }

  const baseName = activeTrip
    ? `dossier-${slugifyFilename(activeTrip.name)}`
    : 'dossier-viaje-calendario-2026-2027';
  const filename = `${baseName}.pdf`;
  const bytes = new Uint8Array(doc.output('arraybuffer'));

  return {
    doc,
    bytes,
    filename,
    pageCount,
    title: summary.title,
  };
}

export function downloadTravelAgencyPdf(options: TravelAgencyPdfOptions): void {
  const {doc, filename} = buildTravelAgencyPdf(options);
  doc.save(filename);
}
