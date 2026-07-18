import ExcelJS from 'exceljs';

// Helper to check if running in a browser environment
const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

/**
 * Generates a high-quality Bar/Column Chart image using HTML5 Canvas.
 */
export function generateBarChartImage(
  data: { label: string; value: number }[],
  title: string,
  colorHex: string = '#3b82f6'
): string {
  if (!isBrowser) return '';

  const canvas = document.createElement('canvas');
  canvas.width = 650;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background gradient
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Card outline
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 40, 45);

  const chartWidth = 530;
  const chartHeight = 250;
  const startX = 65;
  const startY = 330;

  const maxVal = Math.max(...data.map(d => d.value), 1);
  const maxValue = Math.ceil(maxVal * 1.15);

  // Grid lines
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 0.8;
  ctx.setLineDash([4, 4]);
  ctx.fillStyle = '#64748b';
  ctx.font = '10px Arial, sans-serif';

  for (let i = 0; i <= 4; i++) {
    const y = startY - (chartHeight * i) / 4;
    const val = Math.round((maxValue * i) / 4);
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(startX + chartWidth, y);
    ctx.stroke();
    
    ctx.textAlign = 'right';
    ctx.fillText(val.toLocaleString(), startX - 10, y + 3);
  }
  ctx.setLineDash([]); // Reset line dash

  // Draw bars
  const barGap = 24;
  const totalGapsWidth = barGap * (data.length - 1);
  const barWidth = (chartWidth - totalGapsWidth) / data.length;

  data.forEach((d, index) => {
    const barHeight = (d.value / maxValue) * chartHeight;
    const x = startX + index * (barWidth + barGap);
    const y = startY - barHeight;

    // Draw Bar Gradient
    const gradient = ctx.createLinearGradient(x, y, x, startY);
    gradient.addColorStop(0, colorHex);
    gradient.addColorStop(1, adjustColorBrightness(colorHex, -30));
    ctx.fillStyle = gradient;

    ctx.beginPath();
    // Rounded top corners
    if (ctx.roundRect) {
      ctx.roundRect(x, y, barWidth, barHeight, [6, 6, 0, 0]);
    } else {
      ctx.rect(x, y, barWidth, barHeight);
    }
    ctx.fill();

    // Value text on top of bar
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d.value.toLocaleString(), x + barWidth / 2, y - 8);

    // Label at bottom
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.fillText(d.label, x + barWidth / 2, startY + 22);
  });

  return canvas.toDataURL('image/png');
}

/**
 * Generates a high-quality Pie/Donut Chart image using HTML5 Canvas.
 */
export function generatePieChartImage(
  data: { label: string; value: number; color?: string }[],
  title: string
): string {
  if (!isBrowser) return '';

  const canvas = document.createElement('canvas');
  canvas.width = 650;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Card outline
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 40, 45);

  const centerX = 210;
  const centerY = 225;
  const radius = 125;
  const total = data.reduce((s, d) => s + d.value, 0) || 1;

  let startAngle = -Math.PI / 2;
  const defaultColors = ['#3b82f6', '#10b981', '#ea580c', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#6366f1'];

  data.forEach((d, index) => {
    const sliceAngle = (d.value / total) * 2 * Math.PI;
    const endAngle = startAngle + sliceAngle;
    const color = d.color || defaultColors[index % defaultColors.length];

    // Draw slice
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    // Draw white slice separators
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    startAngle = endAngle;
  });

  // Draw inner donut circle to make it look extremely modern and professional
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.55, 0, 2 * Math.PI);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();

  // Draw center summary text
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 9px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TOTAL VOL/VAL', centerX, centerY - 8);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText(total.toLocaleString(), centerX, centerY + 10);

  // Draw Legends
  ctx.textAlign = 'left';
  ctx.font = 'bold 11px Arial, sans-serif';
  data.forEach((d, index) => {
    const x = 390;
    const y = 90 + index * 28;
    const color = d.color || defaultColors[index % defaultColors.length];

    // Colored Pill
    ctx.fillStyle = color;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, 16, 16, 4);
    } else {
      ctx.rect(x, y, 16, 16);
    }
    ctx.fill();

    // Label details
    ctx.fillStyle = '#334155';
    const pct = ((d.value / total) * 100).toFixed(1);
    ctx.fillText(`${d.label}`, x + 26, y + 12);
    
    ctx.fillStyle = '#64748b';
    ctx.font = '10px Arial, sans-serif';
    ctx.fillText(`${d.value.toLocaleString()} (${pct}%)`, x + 26, y + 25);
    ctx.font = 'bold 11px Arial, sans-serif'; // Restore font size
  });

  return canvas.toDataURL('image/png');
}

/**
 * Generates a high-quality Line Chart image using HTML5 Canvas.
 */
export function generateLineChartImage(
  data: { label: string; value: number }[],
  title: string,
  colorHex: string = '#3b82f6'
): string {
  if (!isBrowser) return '';

  const canvas = document.createElement('canvas');
  canvas.width = 650;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Card outline
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 40, 45);

  const chartWidth = 530;
  const chartHeight = 250;
  const startX = 65;
  const startY = 330;

  const maxVal = Math.max(...data.map(d => d.value), 1);
  const maxValue = Math.ceil(maxVal * 1.15);

  // Grid lines
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 0.8;
  ctx.setLineDash([4, 4]);
  ctx.fillStyle = '#64748b';
  ctx.font = '10px Arial, sans-serif';

  for (let i = 0; i <= 4; i++) {
    const y = startY - (chartHeight * i) / 4;
    const val = Math.round((maxValue * i) / 4);
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(startX + chartWidth, y);
    ctx.stroke();
    
    ctx.textAlign = 'right';
    ctx.fillText(val.toLocaleString(), startX - 10, y + 3);
  }
  ctx.setLineDash([]); // Reset line dash

  // Draw chart line
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 3.5;
  ctx.beginPath();

  const stepX = chartWidth / (data.length - 1 || 1);

  data.forEach((d, index) => {
    const x = startX + index * stepX;
    const y = startY - (d.value / maxValue) * chartHeight;
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  // Draw shading under line
  ctx.lineTo(startX + (data.length - 1) * stepX, startY);
  ctx.lineTo(startX, startY);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, startY - chartHeight, 0, startY);
  gradient.addColorStop(0, hexToRgba(colorHex, 0.15));
  gradient.addColorStop(1, hexToRgba(colorHex, 0));
  ctx.fillStyle = gradient;
  ctx.fill();

  // Draw dots and value labels
  data.forEach((d, index) => {
    const x = startX + index * stepX;
    const y = startY - (d.value / maxValue) * chartHeight;

    // Outer circle
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, 2 * Math.PI);
    ctx.fill();

    // Inner white circle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, 2 * Math.PI);
    ctx.fill();

    // Value text
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d.value.toLocaleString(), x, y - 12);

    // X-Axis label
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.fillText(d.label, x, startY + 22);
  });

  return canvas.toDataURL('image/png');
}

/**
 * Generates a high-quality circular Progress Ring Gauge using HTML5 Canvas.
 */
export function generateProgressRingChartImage(
  percentage: number,
  title: string,
  colorHex: string = '#10b981',
  isNegativeIndicator: boolean = false
): string {
  if (!isBrowser) return '';

  const canvas = document.createElement('canvas');
  canvas.width = 650;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Card outline
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 40, 45);

  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2 + 10;
  const radius = 95;

  // Draw background ring
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 18;
  ctx.stroke();

  // Draw progress arc
  const startAngle = -Math.PI / 2;
  const clampedPct = Math.max(0, Math.min(100, percentage));
  const endAngle = startAngle + (clampedPct / 100) * 2 * Math.PI;

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, startAngle, endAngle);
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Center Text (Percentage)
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 36px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${clampedPct.toFixed(1)}%`, centerX, centerY - 10);

  // Subtitle/Status text below percentage
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 11px Arial, sans-serif';
  let statusText = 'SLA TARGET ACHIEVED';
  if (isNegativeIndicator) {
    statusText = clampedPct > 15 ? 'CRITICAL DISPUTE LOSS' : 'OPTIMAL TARGET REACHED';
  } else {
    statusText = clampedPct > 85 ? 'HIGH PERFORMANCE' : 'MONITOR REQUIRED';
  }
  ctx.fillText(statusText, centerX, centerY + 28);

  return canvas.toDataURL('image/png');
}

/**
 * Generates a high-quality Horizontal Bar Chart image using HTML5 Canvas.
 */
export function generateHorizontalBarChartImage(
  data: { label: string; value: number }[],
  title: string,
  colorHex: string = '#3b82f6'
): string {
  if (!isBrowser) return '';

  const canvas = document.createElement('canvas');
  canvas.width = 650;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Card outline
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 40, 45);

  const startX = 150; // Room on left for labels
  const startY = 80;
  const chartWidth = 430;
  const chartHeight = 280;

  const maxVal = Math.max(...data.map(d => d.value), 1);
  const maxValue = Math.ceil(maxVal * 1.15);

  const barGap = 16;
  const barHeight = (chartHeight - barGap * (data.length - 1)) / data.length;

  data.forEach((d, index) => {
    const y = startY + index * (barHeight + barGap);
    const barWidth = (d.value / maxValue) * chartWidth;

    // Draw grid tick line
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 0.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(startX, y + barHeight / 2);
    ctx.lineTo(startX + chartWidth, y + barHeight / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Bar
    const gradient = ctx.createLinearGradient(startX, y, startX + barWidth, y);
    gradient.addColorStop(0, colorHex);
    gradient.addColorStop(1, adjustColorBrightness(colorHex, -15));
    ctx.fillStyle = gradient;

    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(startX, y, barWidth, barHeight, [0, 4, 4, 0]);
    } else {
      ctx.rect(startX, y, barWidth, barHeight);
    }
    ctx.fill();

    // Label Text (on left of bar)
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(d.label, startX - 12, y + barHeight / 2 + 4);

    // Value text (on right of bar)
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(d.value.toLocaleString(), startX + barWidth + 8, y + barHeight / 2 + 4);
  });

  return canvas.toDataURL('image/png');
}

/**
 * Universal styling runner for Excel worksheets to maintain a premium uniform style.
 */
function applyWorksheetStyles(
  worksheet: ExcelJS.Worksheet,
  currencyCols: number[] = [],
  highlightCols: number[] = [],
  percentageCols: number[] = []
) {
  // 1. Header Styling
  const headerRow = worksheet.getRow(1);
  headerRow.height = 28;
  headerRow.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1E293B' }, // Slate 800 - extremely sleek dark gray/blue
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

  // 2. Data Row Alternating Fills and Column Alignment
  const rowCount = worksheet.rowCount;
  const colCount = worksheet.columnCount;

  for (let r = 2; r <= rowCount; r++) {
    const row = worksheet.getRow(r);
    row.height = 22;

    const isEven = r % 2 === 0;
    const defaultFill: ExcelJS.Fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: isEven ? 'FFF8FAFC' : 'FFFFFFFF' }, // Alternate Slate 50 and pure white
    };

    for (let c = 1; c <= colCount; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Segoe UI', size: 10, color: { argb: 'FF334155' } };
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };

      // Apply default row striping
      cell.fill = defaultFill;

      // Handle currency columns styling & formatting
      if (currencyCols.includes(c)) {
        cell.numFmt = '#,##0.00 "ETB"';
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        cell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FF16A34A' } }; // Sleek Green-600
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isEven ? 'FFF0FDF4' : 'FFF2FBF2' }, // subtle light green tint
        };
      } else if (percentageCols.includes(c)) {
        cell.numFmt = '0.0"%"';
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        cell.font = { name: 'Segoe UI', size: 10, bold: true };
      } else if (highlightCols.includes(c)) {
        cell.font = { name: 'Segoe UI', size: 10, bold: true };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      } else {
        // Standard alignments based on value type
        const value = cell.value;
        if (typeof value === 'number') {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (value instanceof Date) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        }
      }
    }
  }

  // 3. Auto-fit column widths
  worksheet.columns.forEach(column => {
    let maxLen = 0;
    column.eachCell?.({ includeEmpty: true }, cell => {
      let formattedVal = '';
      if (cell.value instanceof Date) {
        formattedVal = cell.value.toLocaleString();
      } else if (cell.value !== null && cell.value !== undefined) {
        formattedVal = String(cell.value);
      }
      if (formattedVal.length > maxLen) {
        maxLen = formattedVal.length;
      }
    });
    column.width = Math.max(maxLen + 4, 14); // min width of 14 for breathing room
  });
}

/**
 * Downloads a generated excel workbook using native Blob and virtual link click.
 */
async function triggerExcelDownload(workbook: ExcelJS.Workbook, filename: string) {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * =========================================================================
 * 1. ORDER LEDGER EXPORT (Used on Admin general ledger views)
 * =========================================================================
 */
export async function exportOrderLedgerExcel(orders: any[], userProfiles: any) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'WuhaLink Admin';
  workbook.created = new Date();

  // Sheet 1: Master Ledger Data Table
  const dataSheet = workbook.addWorksheet('Master Ledger');
  
  const headers = [
    'Order ID',
    'Service Type',
    'Status',
    'Date & Time',
    'Sub-City',
    'Woreda',
    'Customer Name',
    'Phone Number',
    'Price (ETB)',
    'Driver ID',
    'Job Duration'
  ];

  dataSheet.addRow(headers);

  orders.forEach(o => {
    const p = userProfiles[o.creatorId] || {};
    
    let acceptedTime = o.acceptedAt;
    let completedTime = o.completedAt;
    let durationStr = '—';
    if (o.history) {
      if (!acceptedTime) {
        const acceptEntry = o.history.find((h: any) => 
          h.action.toLowerCase().includes('accepted') || 
          h.action.toLowerCase().includes('status: accepted')
        );
        if (acceptEntry) acceptedTime = acceptEntry.timestamp;
      }
      if (!completedTime) {
        const completeEntry = o.history.find((h: any) => 
          h.action.toLowerCase().includes('completed') || 
          h.action.toLowerCase().includes('status: completed') ||
          h.action.toLowerCase().includes('force update: completed')
        );
        if (completeEntry) completedTime = completeEntry.timestamp;
      }
    }
    if (acceptedTime && completedTime && completedTime >= acceptedTime) {
      const diffMs = completedTime - acceptedTime;
      const diffMins = Math.floor(diffMs / 60000);
      const secs = Math.floor((diffMs % 60000) / 1000);
      durationStr = diffMins > 0 ? `${diffMins}m ${secs}s` : `${secs}s`;
    } else if (acceptedTime && (o.status === 'ACCEPTED' || o.status === 'ARRIVING')) {
      const diffMs = Date.now() - acceptedTime;
      const diffMins = Math.floor(diffMs / 60000);
      const secs = Math.floor((diffMs % 60000) / 1000);
      durationStr = diffMins > 0 ? `${diffMins}m ${secs}s (Active)` : `${secs}s (Active)`;
    }

    dataSheet.addRow([
      o.id.toUpperCase(),
      o.type,
      o.status,
      new Date(o.createdAt),
      p.subCity || o.details?.subCity || 'N/A',
      p.woreda || o.details?.woreda || 'N/A',
      p.name || o.clientName || 'Household',
      p.phoneNumber || 'N/A',
      o.price || 0,
      o.driverId || 'N/A',
      durationStr
    ]);
  });

  applyWorksheetStyles(dataSheet, [9], [1, 3]);

  // Sheet 2: Visual Charts Dashboard
  if (isBrowser) {
    const chartSheet = workbook.addWorksheet('Visual Charts');
    chartSheet.views = [{ showGridLines: true }];

    const typeCount: { [k: string]: number } = {};
    const statusCount: { [k: string]: number } = {};
    orders.forEach(o => {
      typeCount[o.type] = (typeCount[o.type] || 0) + 1;
      statusCount[o.status] = (statusCount[o.status] || 0) + 1;
    });

    const typeChartData = Object.entries(typeCount).map(([label, value]) => ({ label, value }));
    const statusChartData = Object.entries(statusCount).map(([label, value]) => ({ label, value }));

    const barChartImgBase64 = generateBarChartImage(
      typeChartData.length ? typeChartData : [{ label: 'Water', value: 1 }],
      'Dispatches by Service Type',
      '#3b82f6'
    );
    const pieChartImgBase64 = generatePieChartImage(
      statusChartData.length ? statusChartData : [{ label: 'PENDING', value: 1 }],
      'Fulfillment Status Distribution'
    );

    if (barChartImgBase64) {
      const imgId1 = workbook.addImage({ base64: barChartImgBase64, extension: 'png' });
      chartSheet.addImage(imgId1, {
        tl: { col: 1, row: 2 },
        ext: { width: 480, height: 310 }
      });
    }

    if (pieChartImgBase64) {
      const imgId2 = workbook.addImage({ base64: pieChartImgBase64, extension: 'png' });
      chartSheet.addImage(imgId2, {
        tl: { col: 10, row: 2 },
        ext: { width: 480, height: 310 }
      });
    }

    chartSheet.getCell('B1').value = 'WuhaLink Dispatch & Operations Visual Analytics';
    chartSheet.getCell('B1').font = { name: 'Segoe UI', size: 14, bold: true, color: { argb: 'FF1E293B' } };
  }

  await triggerExcelDownload(workbook, `wuhalink_ledger_export_${Date.now()}.xlsx`);
}

/**
 * =========================================================================
 * 2. ANALYTICS REPORT EXPORT (Detailed Admin Analytics & KPI Reports)
 * =========================================================================
 */
export async function exportAnalyticsExcel(
  activeOrders: number,
  criticalPending: number,
  pendingTransactionsCount: number,
  topWoreda: string,
  completionRate: number,
  deadMileRate: number,
  orders: any[],
  transactions: any[]
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'WuhaLink Admin Operations';
  workbook.created = new Date();

  // -------------------------------------------------------------------------
  // Sheet 1: Executive Dashboard (KPIs + 6 Visual Charts Grid)
  // -------------------------------------------------------------------------
  const dashboardSheet = workbook.addWorksheet('Executive BI Dashboard');
  dashboardSheet.views = [{ showGridLines: true }];

  // Title Row
  dashboardSheet.getCell('B2').value = 'WUHALINK OPERATIONS EXECUTIVE COMMAND CENTER';
  dashboardSheet.getCell('B2').font = { name: 'Segoe UI', size: 16, bold: true, color: { argb: 'FF1E293B' } };
  dashboardSheet.getCell('B3').value = `Generated: ${new Date().toLocaleDateString('en-US', { hour: '2-digit', minute: '2-digit' as any })} | Data Scope: Live System Telemetry`;
  dashboardSheet.getCell('B3').font = { name: 'Segoe UI', size: 9, italic: true, color: { argb: 'FF64748B' } };

  // KPI Summary Block
  dashboardSheet.getCell('B5').value = 'KPI Metric';
  dashboardSheet.getCell('C5').value = 'Value';
  dashboardSheet.getCell('D5').value = 'Context';
  dashboardSheet.getRow(5).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  dashboardSheet.getRow(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };

  const kpis = [
    ['Active Route Dispatches', activeOrders, 'Currently active drivers on road'],
    ['Critical Emergency Tasks', criticalPending, 'Bypass matching active queue'],
    ['Pending Escrow Funds', pendingTransactionsCount, 'Double-entry security hold'],
    ['Current Standing Champion', topWoreda, 'Top active Woreda Wars region'],
    ['Overall Fulfillment SLA', `${completionRate}%`, 'Completed jobs execution SLA'],
    ['Dead-Mile Loss Rate', `${deadMileRate}%`, 'Cancelled runs travel overhead']
  ];

  kpis.forEach((k, idx) => {
    const rowNum = 6 + idx;
    dashboardSheet.getCell(`B${rowNum}`).value = k[0];
    dashboardSheet.getCell(`C${rowNum}`).value = k[1];
    dashboardSheet.getCell(`D${rowNum}`).value = k[2];

    dashboardSheet.getCell(`B${rowNum}`).font = { name: 'Segoe UI', size: 10, color: { argb: 'FF334155' } };
    dashboardSheet.getCell(`C${rowNum}`).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    dashboardSheet.getCell(`D${rowNum}`).font = { name: 'Segoe UI', size: 9, color: { argb: 'FF64748B' } };

    const isEven = idx % 2 === 0;
    const bg = isEven ? 'FFF8FAFC' : 'FFFFFFFF';
    dashboardSheet.getCell(`B${rowNum}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    dashboardSheet.getCell(`C${rowNum}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    dashboardSheet.getCell(`D${rowNum}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };

    dashboardSheet.getCell(`B${rowNum}`).border = { bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } } };
    dashboardSheet.getCell(`C${rowNum}`).border = { bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } } };
    dashboardSheet.getCell(`D${rowNum}`).border = { bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } } };
  });

  // Calculate and Compile data for the **6 distinct charts**
  if (isBrowser) {
    // 1. SLA Completion Rate (Gauge Progress Ring)
    const chart1Img = generateProgressRingChartImage(completionRate, 'Service Delivery Success (SLA Rate)', '#10b981', false);

    // 2. Dead-Mile Inefficiency Rate (Gauge Progress Ring - Negative Indicator)
    const chart2Img = generateProgressRingChartImage(deadMileRate, 'Fleet Dead-Mile Inefficiency Overhead', '#ef4444', true);

    // 3. Daily Dispatch Trends (Line Chart - Last 7 Days)
    const dailyMap: { [k: string]: number } = {};
    orders.forEach(o => {
      const dateStr = new Date(o.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dailyMap[dateStr] = (dailyMap[dateStr] || 0) + 1;
    });
    const sortedDaily = Object.entries(dailyMap)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => new Date(a.label).getTime() - new Date(b.label).getTime())
      .slice(-7);
    const chart3Img = generateLineChartImage(
      sortedDaily.length ? sortedDaily : [{ label: 'Zero', value: 0 }],
      '7-Day Rolling Dispatch Volume Trend',
      '#3b82f6'
    );

    // 4. Fulfillment status distribution (Donut Pie)
    const statusMap: { [k: string]: number } = {};
    orders.forEach(o => {
      statusMap[o.status] = (statusMap[o.status] || 0) + 1;
    });
    const statusPie = Object.entries(statusMap).map(([label, value]) => ({ label, value }));
    const chart4Img = generatePieChartImage(
      statusPie.length ? statusPie : [{ label: 'No Data', value: 1 }],
      'Operational Status Distribution'
    );

    // 5. Regular vs Emergency (Donut Pie)
    let emergency = 0, regular = 0;
    orders.forEach(o => {
      if (o.priority === 'EMERGENCY' || o.isEmergency) {
        emergency++;
      } else {
        regular++;
      }
    });
    const priorityPie = [
      { label: 'Standard Regular', value: regular, color: '#3b82f6' },
      { label: 'Bypass Emergency', value: emergency, color: '#f97316' }
    ];
    const chart5Img = generatePieChartImage(priorityPie, 'Dispatch Priority Inception Share');

    // 6. Geographic Distribution (Horizontal Bar Chart)
    const geoMap: { [k: string]: number } = {};
    orders.forEach(o => {
      const sc = o.subCity || o.details?.subCity || 'Bole';
      geoMap[sc] = (geoMap[sc] || 0) + 1;
    });
    const geoBars = Object.entries(geoMap)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5); // top 5
    const chart6Img = generateHorizontalBarChartImage(
      geoBars.length ? geoBars : [{ label: 'Bole', value: 1 }],
      'Top Dispatches by Sub-City',
      '#8b5cf6'
    );

    // Insert all 6 charts in a clean, highly structured 3x2 grid!
    // Row Grid Positions: Row 14 (Charts 1 & 2), Row 37 (Charts 3 & 4), Row 60 (Charts 5 & 6)
    const chartPlacements = [
      { base64: chart1Img, tl: { col: 1, row: 14 } },  // B14
      { base64: chart2Img, tl: { col: 10, row: 14 } }, // K14
      { base64: chart3Img, tl: { col: 1, row: 37 } },  // B37
      { base64: chart4Img, tl: { col: 10, row: 37 } }, // K37
      { base64: chart5Img, tl: { col: 1, row: 60 } },  // B60
      { base64: chart6Img, tl: { col: 10, row: 60 } }  // K60
    ];

    chartPlacements.forEach(ch => {
      if (ch.base64) {
        const imgId = workbook.addImage({ base64: ch.base64, extension: 'png' });
        dashboardSheet.addImage(imgId, {
          tl: ch.tl,
          ext: { width: 500, height: 320 }
        });
      }
    });
  }

  // Set widths for dashboard columns
  dashboardSheet.getColumn(2).width = 28;
  dashboardSheet.getColumn(3).width = 16;
  dashboardSheet.getColumn(4).width = 38;

  // -------------------------------------------------------------------------
  // Sheet 2: Detailed KPI Reference Table
  // -------------------------------------------------------------------------
  const kpiSheet = workbook.addWorksheet('SLA Metrics Table');
  kpiSheet.addRow(['SLA KPI Indicator Name', 'Current Measured Value', 'Strategic Context Reference Notes']);
  kpis.forEach(k => kpiSheet.addRow(k));
  applyWorksheetStyles(kpiSheet, [], [1, 2]);

  // -------------------------------------------------------------------------
  // Sheet 3: Dispatches Registry
  // -------------------------------------------------------------------------
  const orderSheet = workbook.addWorksheet('Dispatches Registry');
  orderSheet.addRow([
    'Order ID',
    'Service Type',
    'Status',
    'Created Timestamp',
    'Sub-City',
    'Woreda',
    'Capacity (Liters)',
    'Hose Length (M)',
    'Floor Elevation',
    'Base Price (ETB)',
    'Assigned Driver'
  ]);

  orders.forEach(o => {
    orderSheet.addRow([
      o.id.toUpperCase(),
      o.type,
      o.status,
      new Date(o.createdAt),
      o.subCity || o.details?.subCity || 'N/A',
      o.woreda || o.details?.woreda || 'N/A',
      o.details?.quantity || o.volume || 10000,
      o.details?.hoseLength || o.hoseLength || 15,
      o.details?.floorLevel || o.floorLevel || 'Ground',
      o.price || 0,
      o.driverId || 'N/A'
    ]);
  });
  applyWorksheetStyles(orderSheet, [10], [1, 3]);

  // -------------------------------------------------------------------------
  // Sheet 4: Escrow Financial Ledger
  // -------------------------------------------------------------------------
  const financeSheet = workbook.addWorksheet('Escrow Financial Ledger');
  financeSheet.addRow([
    'Transaction ID',
    'Linked Order ID',
    'Timestamp',
    'Transaction Type',
    'Transfer Amount (ETB)',
    'Release Status',
    'Sender Account',
    'Receiver Account'
  ]);

  transactions.forEach(tx => {
    financeSheet.addRow([
      tx.id.toUpperCase(),
      tx.orderId ? tx.orderId.toUpperCase() : 'N/A',
      new Date(tx.timestamp),
      tx.type || 'PAYOUT',
      tx.amount || 0,
      tx.status || 'RELEASED',
      tx.senderId || 'System Escrow',
      tx.receiverId || 'Driver Wallet'
    ]);
  });
  applyWorksheetStyles(financeSheet, [5], [1, 4, 6]);

  // -------------------------------------------------------------------------
  // Sheet 5: Geographic Standings
  // -------------------------------------------------------------------------
  const geoSheet = workbook.addWorksheet('Geographic Standings');
  geoSheet.addRow(['Geographic Sector Label', 'Total Orders Dispatched', 'Estimated Contribution %']);
  
  const geoMapGlobal: { [k: string]: number } = {};
  orders.forEach(o => {
    const r = o.subCity || o.details?.subCity || 'Bole';
    geoMapGlobal[r] = (geoMapGlobal[r] || 0) + 1;
  });

  const totalO = orders.length || 1;
  Object.entries(geoMapGlobal).forEach(([region, count]) => {
    const pct = ((count / totalO) * 100);
    geoSheet.addRow([region, count, pct]);
  });
  applyWorksheetStyles(geoSheet, [], [1], [3]);

  await triggerExcelDownload(workbook, `WuhaLink_Admin_Executive_BI_Report_${Date.now()}.xlsx`);
}

/**
 * =========================================================================
 * 3. AUDIT LOGS EXPORT (Security and system operations audit logs)
 * =========================================================================
 */
export async function exportAuditLogsExcel(logs: any[]) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'WuhaLink Admin';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Security Audit Ledger');
  const headers = ['Log ID', 'Admin ID', 'Action Type', 'Target User ID', 'Order ID', 'Activity Notes', 'Date & Time'];
  sheet.addRow(headers);

  logs.forEach(l => {
    sheet.addRow([
      l.logId.toUpperCase(),
      l.adminId,
      l.actionType,
      l.targetUserId || 'N/A',
      l.orderId || 'N/A',
      l.notes,
      new Date(l.timestamp)
    ]);
  });

  applyWorksheetStyles(sheet, [], [1, 3]);

  await triggerExcelDownload(workbook, `wuhalink_audit_logs_${Date.now()}.xlsx`);
}

/**
 * =========================================================================
 * 4. CORPORATE STATEMENT EXPORT (B2B Corporate Account Statements)
 * =========================================================================
 */
export async function exportCorporateStatementExcel(paymentLedger: any[], orders: any[]) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'WuhaLink Enterprise Portal';
  workbook.created = new Date();

  // -------------------------------------------------------------------------
  // Sheet 1: Enterprise BI Dashboard (Key Summary + 6 Corporate Charts)
  // -------------------------------------------------------------------------
  const dashboardSheet = workbook.addWorksheet('Enterprise BI Dashboard');
  dashboardSheet.views = [{ showGridLines: true }];

  dashboardSheet.getCell('B2').value = 'WUHALINK ENTERPRISE CORPORATE ANALYTICS';
  dashboardSheet.getCell('B2').font = { name: 'Segoe UI', size: 16, bold: true, color: { argb: 'FF5B21B6' } }; // Corporate Purple
  dashboardSheet.getCell('B3').value = `Generated: ${new Date().toLocaleDateString('en-US')} | Scope: Unified Branch Operations and Billing`;
  dashboardSheet.getCell('B3').font = { name: 'Segoe UI', size: 9, italic: true, color: { argb: 'FF64748B' } };

  // Calculate high-level summary metrics
  const totalSpend = paymentLedger.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  const totalB2BOrdersCount = orders.length;
  const completedB2B = orders.filter(o => o.status === 'COMPLETED').length;
  const canceledB2B = orders.filter(o => o.status === 'CANCELLED').length;
  const b2bSlaRate = totalB2BOrdersCount ? Math.round((completedB2B / totalB2BOrdersCount) * 100) : 100;
  
  // Total Liters Delivered
  const totalLitersDelivered = orders
    .filter(o => o.status === 'COMPLETED' && o.type === 'WATER')
    .reduce((sum, o) => sum + (o.details?.quantity || o.volume || 0), 0);

  // Number of active branches
  const uniqueBranches = new Set(orders.map(o => o.details?.branchName || 'Default Branch'));

  dashboardSheet.getCell('B5').value = 'Corporate Metric';
  dashboardSheet.getCell('C5').value = 'Value';
  dashboardSheet.getCell('D5').value = 'Context';
  dashboardSheet.getRow(5).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  dashboardSheet.getRow(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5B21B6' } }; // Purple header

  const corpKpis = [
    ['Total Billing Expenditures', totalSpend, 'Aggregated across all active branches'],
    ['Total Registered Branches', uniqueBranches.size, 'Active operational locations'],
    ['Total Placed Orders', totalB2BOrdersCount, 'Dispatched contract orders'],
    ['Successful Deliveries', completedB2B, 'Completed and verified via OTP'],
    ['Corporate Delivery SLA', `${b2bSlaRate}%`, 'Completed orders execution rate'],
    ['Total Water Delivered', `${totalLitersDelivered.toLocaleString()} L`, 'Liters pumped to branch reservoirs']
  ];

  corpKpis.forEach((k, idx) => {
    const rowNum = 6 + idx;
    dashboardSheet.getCell(`B${rowNum}`).value = k[0];
    dashboardSheet.getCell(`C${rowNum}`).value = k[1];
    dashboardSheet.getCell(`D${rowNum}`).value = k[2];

    dashboardSheet.getCell(`B${rowNum}`).font = { name: 'Segoe UI', size: 10, color: { argb: 'FF334155' } };
    dashboardSheet.getCell(`C${rowNum}`).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    dashboardSheet.getCell(`D${rowNum}`).font = { name: 'Segoe UI', size: 9, color: { argb: 'FF64748B' } };

    if (idx === 0) {
      dashboardSheet.getCell(`C${rowNum}`).numFmt = '#,##0.00 "ETB"';
    }

    const isEven = idx % 2 === 0;
    const bg = isEven ? 'FFFDF4FF' : 'FFFFFFFF'; // Light purple/pink alternate stripes
    dashboardSheet.getCell(`B${rowNum}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    dashboardSheet.getCell(`C${rowNum}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    dashboardSheet.getCell(`D${rowNum}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };

    dashboardSheet.getCell(`B${rowNum}`).border = { bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } } };
    dashboardSheet.getCell(`C${rowNum}`).border = { bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } } };
    dashboardSheet.getCell(`D${rowNum}`).border = { bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } } };
  });

  // Compile data and build **6 beautiful corporate charts**
  if (isBrowser) {
    // Chart 1: Corporate SLA Rate (Progress Ring)
    const chart1Img = generateProgressRingChartImage(b2bSlaRate, 'Enterprise Order Delivery Success SLA', '#10b981', false);

    // Chart 2: Contract Quota Consumption (Progress Ring - total water out of 150k liters)
    const contractQuotaPct = Math.min(100, Math.round((totalLitersDelivered / 150000) * 100));
    const chart2Img = generateProgressRingChartImage(contractQuotaPct, 'Monthly Water Quota Consumption SLA', '#3b82f6', false);

    // Chart 3: Expenditure Trend (Line Chart)
    const dailySpendMap: { [k: string]: number } = {};
    paymentLedger.forEach(tx => {
      const dateKey = new Date(tx.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dailySpendMap[dateKey] = (dailySpendMap[dateKey] || 0) + tx.amount;
    });
    const sortedDailySpend = Object.entries(dailySpendMap)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => new Date(a.label).getTime() - new Date(b.label).getTime())
      .slice(-7);
    const chart3Img = generateLineChartImage(
      sortedDailySpend.length ? sortedDailySpend : [{ label: 'Today', value: 0 }],
      '7-Day Corporate Spend Trend (ETB)',
      '#10b981'
    );

    // Chart 4: Spent Allocation by Service Type (Pie Donut)
    let waterSpend = 0;
    let wasteSpend = 0;
    paymentLedger.forEach(tx => {
      const order = orders.find(o => o.id === tx.orderId);
      if (order?.type === 'WATER') {
        waterSpend += tx.amount;
      } else {
        wasteSpend += tx.amount;
      }
    });
    const spendSplit = [
      { label: 'Water Deliveries', value: waterSpend, color: '#3b82f6' },
      { label: 'Wastewater Pumping', value: wasteSpend, color: '#ea580c' }
    ];
    const chart4Img = generatePieChartImage(spendSplit, 'Expense Split by Service Line');

    // Chart 5: Spent by Branch Location (Horizontal Bar Chart)
    const branchSpendMap: { [k: string]: number } = {};
    orders.forEach(o => {
      const branch = o.details?.branchName || 'Default Branch';
      if (o.status === 'COMPLETED') {
        branchSpendMap[branch] = (branchSpendMap[branch] || 0) + (o.price || 0);
      }
    });
    const branchSpendBars = Object.entries(branchSpendMap)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
    const chart5Img = generateHorizontalBarChartImage(
      branchSpendBars.length ? branchSpendBars : [{ label: 'Default Branch', value: 1 }],
      'Branch Expenditure Standings (ETB)',
      '#8b5cf6'
    );

    // Chart 6: Order Volumes by Branch (Bar Column Chart)
    const branchOrderMap: { [k: string]: number } = {};
    orders.forEach(o => {
      const branch = o.details?.branchName || 'Default Branch';
      branchOrderMap[branch] = (branchOrderMap[branch] || 0) + 1;
    });
    const branchOrderColumns = Object.entries(branchOrderMap)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
    const chart6Img = generateBarChartImage(
      branchOrderColumns.length ? branchOrderColumns : [{ label: 'Default Branch', value: 1 }],
      'Dispatch Frequency by Branch',
      '#ea580c'
    );

    // Insert B2B Charts in the same elegant 3x2 grid layout
    const chartPlacements = [
      { base64: chart1Img, tl: { col: 1, row: 14 } },
      { base64: chart2Img, tl: { col: 10, row: 14 } },
      { base64: chart3Img, tl: { col: 1, row: 37 } },
      { base64: chart4Img, tl: { col: 10, row: 37 } },
      { base64: chart5Img, tl: { col: 1, row: 60 } },
      { base64: chart6Img, tl: { col: 10, row: 60 } }
    ];

    chartPlacements.forEach(ch => {
      if (ch.base64) {
        const imgId = workbook.addImage({ base64: ch.base64, extension: 'png' });
        dashboardSheet.addImage(imgId, {
          tl: ch.tl,
          ext: { width: 500, height: 320 }
        });
      }
    });
  }

  // Set widths for dashboard columns
  dashboardSheet.getColumn(2).width = 28;
  dashboardSheet.getColumn(3).width = 16;
  dashboardSheet.getColumn(4).width = 38;

  // -------------------------------------------------------------------------
  // Sheet 2: Statement Ledger
  // -------------------------------------------------------------------------
  const statementSheet = workbook.addWorksheet('Billing Ledger');
  const headers = [
    'Transaction ID',
    'Order ID',
    'Date & Time',
    'Service Type',
    'Details',
    'Branch Name',
    'Payment Method',
    'Amount (ETB)',
    'Status'
  ];
  statementSheet.addRow(headers);

  paymentLedger.forEach(tx => {
    const order = orders.find(o => o.id === tx.orderId);
    const serviceType = order ? order.type : 'SERVICE';
    const reqDetails = serviceType === 'WATER' ? `${order?.details?.quantity || order?.volume || 10000}L` : `${order?.details?.weight || order?.bags || 1} Bags`;
    const orderIdShort = order?.id.toUpperCase() || 'N/A';
    const branchName = order?.details?.branchName || 'Default Head Office';
    
    statementSheet.addRow([
      tx.id.toUpperCase(),
      orderIdShort,
      new Date(tx.timestamp),
      serviceType,
      reqDetails,
      branchName,
      order?.paymentMethod || 'Corporate Credit',
      tx.amount,
      tx.status || 'Settled'
    ]);
  });

  applyWorksheetStyles(statementSheet, [8], [1, 2, 9]);

  // -------------------------------------------------------------------------
  // Sheet 3: Corporate Orders Registry
  // -------------------------------------------------------------------------
  const orderSheet = workbook.addWorksheet('Dispatches Registry');
  orderSheet.addRow([
    'Order ID',
    'Service Type',
    'Branch Location',
    'Status',
    'Placed On',
    'Sub-City',
    'Woreda',
    'Required Hose (M)',
    'Elevation Floor',
    'Total Price (ETB)'
  ]);

  orders.forEach(o => {
    orderSheet.addRow([
      o.id.toUpperCase(),
      o.type,
      o.details?.branchName || 'Default Branch',
      o.status,
      new Date(o.createdAt),
      o.details?.subCity || 'Bole',
      o.details?.woreda || '03',
      o.details?.hoseLength || 15,
      o.details?.floorLevel || 'Ground',
      o.price || 0
    ]);
  });
  applyWorksheetStyles(orderSheet, [10], [1, 4]);

  // -------------------------------------------------------------------------
  // Sheet 4: Branch Performance Breakdown
  // -------------------------------------------------------------------------
  const branchSheet = workbook.addWorksheet('Branch Operations Breakdown');
  branchSheet.addRow([
    'Branch Name',
    'Sub-City Sector',
    'Woreda Unit',
    'Total Dispatches Placed',
    'Successful Deliveries',
    'Total Expenditures (ETB)'
  ]);

  const branchesBreakdown: { [k: string]: { subCity: string; woreda: string; total: number; completed: number; spent: number } } = {};
  orders.forEach(o => {
    const bName = o.details?.branchName || 'Default Branch';
    if (!branchesBreakdown[bName]) {
      branchesBreakdown[bName] = {
        subCity: o.details?.subCity || 'Bole',
        woreda: o.details?.woreda || '03',
        total: 0,
        completed: 0,
        spent: 0
      };
    }
    branchesBreakdown[bName].total++;
    if (o.status === 'COMPLETED') {
      branchesBreakdown[bName].completed++;
      branchesBreakdown[bName].spent += (o.price || 0);
    }
  });

  Object.entries(branchesBreakdown).forEach(([name, b]) => {
    branchSheet.addRow([
      name,
      b.subCity,
      b.woreda,
      b.total,
      b.completed,
      b.spent
    ]);
  });
  applyWorksheetStyles(branchSheet, [6], [1, 4, 5]);

  await triggerExcelDownload(workbook, `Corporate_Enterprise_Statement_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * =========================================================================
 * HELPER UTILITIES
 * =========================================================================
 */

function adjustColorBrightness(hex: string, percent: number): string {
  let R = parseInt(hex.substring(1, 3), 16);
  let G = parseInt(hex.substring(3, 5), 16);
  let B = parseInt(hex.substring(5, 7), 16);

  R = Math.max(0, Math.min(255, R + (R * percent) / 100));
  G = Math.max(0, Math.min(255, G + (G * percent) / 100));
  B = Math.max(0, Math.min(255, B + (B * percent) / 100));

  const rHex = Math.round(R).toString(16).padStart(2, '0');
  const gHex = Math.round(G).toString(16).padStart(2, '0');
  const bHex = Math.round(B).toString(16).padStart(2, '0');

  return `#${rHex}${gHex}${bHex}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const R = parseInt(hex.substring(1, 3), 16);
  const G = parseInt(hex.substring(3, 5), 16);
  const B = parseInt(hex.substring(5, 7), 16);
  return `rgba(${R}, ${G}, ${B}, ${alpha})`;
}
