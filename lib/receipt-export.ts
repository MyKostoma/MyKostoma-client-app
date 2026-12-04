export interface ReceiptLineItem {
  label: string;
  description?: string;
  amount: string;
}

export interface ReceiptDocumentData {
  receiptNumber: string;
  issuedDate: string;
  statusLabel: string;
  title: string;
  referenceCode: string;
  orderCode?: string;
  quoteCode?: string;
  providerName: string;
  providerLocation?: string;
  customerName?: string;
  paymentMethod?: string;
  escrowStatus?: string;
  items: ReceiptLineItem[];
  subtotal: string;
  feeLabel?: string;
  feeAmount?: string;
  totalAmount: string;
  notes?: string;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const testLine = current ? `${current} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = testLine;
    }
  }

  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

export function renderReceiptToCanvas(
  data: ReceiptDocumentData
): HTMLCanvasElement {
  const width = 840;
  const paddingX = 52;
  const contentWidth = width - paddingX * 2;
  const scale = 2;

  const measureCanvas = document.createElement("canvas");
  const mCtx = measureCanvas.getContext("2d");
  const itemHeights = data.items.map((item) => {
    if (!mCtx) return 52;
    mCtx.font = "500 13px system-ui, -apple-system, sans-serif";
    const descLines = item.description
      ? wrapText(mCtx, item.description, contentWidth - 190)
      : [];
    return 44 + descLines.length * 18;
  });

  const notesLines =
    mCtx && data.notes
      ? wrapText(mCtx, data.notes, contentWidth - 32)
      : [];
  const itemsTotalHeight = itemHeights.reduce((acc, h) => acc + h, 0);
  const notesHeight = data.notes ? 48 + notesLines.length * 18 : 0;
  const feeHeight = data.feeLabel && data.feeAmount ? 28 : 0;
  const totalHeight = Math.max(
    860,
    460 + itemsTotalHeight + feeHeight + notesHeight + 170
  );

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = totalHeight * scale;

  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.scale(scale, scale);

  // Crisp paper background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, totalHeight);

  // Top accent bar
  ctx.fillStyle = "#E8175C";
  ctx.fillRect(0, 0, width, 8);

  // Header brand
  let y = 52;
  ctx.fillStyle = "#0B0D0E";
  ctx.font = "800 26px system-ui, -apple-system, sans-serif";
  ctx.fillText("MyKostoma", paddingX, y);

  ctx.fillStyle = "#64748B";
  ctx.font = "600 11px system-ui, -apple-system, sans-serif";
  ctx.fillText("OFFICIAL TRANSACTION RECEIPT", paddingX, y + 20);

  // Status badge on top-right
  const statusText = data.statusLabel.toUpperCase();
  ctx.font = "700 11px system-ui, -apple-system, sans-serif";
  const badgeWidth = Math.max(96, ctx.measureText(statusText).width + 28);
  const badgeX = width - paddingX - badgeWidth;
  ctx.fillStyle = "#E9F9EF";
  ctx.beginPath();
  ctx.roundRect(badgeX, y - 20, badgeWidth, 28, 14);
  ctx.fill();
  ctx.fillStyle = "#15803D";
  ctx.textAlign = "center";
  ctx.fillText(statusText, badgeX + badgeWidth / 2, y - 2);
  ctx.textAlign = "left";

  y += 44;
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(paddingX, y);
  ctx.lineTo(width - paddingX, y);
  ctx.stroke();

  // Receipt title & metadata grid
  y += 32;
  ctx.fillStyle = "#0B0D0E";
  ctx.font = "700 20px system-ui, -apple-system, sans-serif";
  const titleLines = wrapText(ctx, data.title, contentWidth);
  for (const line of titleLines) {
    ctx.fillText(line, paddingX, y);
    y += 26;
  }

  y += 8;
  const metaPairs: [string, string][] = [
    ["Receipt No.", data.receiptNumber],
    ["Issued Date", data.issuedDate],
    ["Reference", data.referenceCode],
    ["Provider", data.providerName],
  ];
  if (data.orderCode) metaPairs.push(["Order Code", data.orderCode]);
  if (data.quoteCode) metaPairs.push(["Quote Code", data.quoteCode]);
  if (data.paymentMethod) metaPairs.push(["Payment Method", data.paymentMethod]);
  if (data.escrowStatus) metaPairs.push(["Escrow Protection", data.escrowStatus]);

  const colWidth = contentWidth / 2;
  for (let i = 0; i < metaPairs.length; i += 2) {
    const left = metaPairs[i];
    const right = metaPairs[i + 1];

    ctx.fillStyle = "#64748B";
    ctx.font = "700 10px system-ui, -apple-system, sans-serif";
    ctx.fillText(left[0].toUpperCase(), paddingX, y);
    if (right) {
      ctx.fillText(right[0].toUpperCase(), paddingX + colWidth, y);
    }

    y += 18;
    ctx.fillStyle = "#0B0D0E";
    ctx.font = "600 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(left[1], paddingX, y);
    if (right) {
      ctx.fillText(right[1], paddingX + colWidth, y);
    }
    y += 28;
  }

  y += 8;
  // Itemized breakdown header
  ctx.fillStyle = "#F8FAFC";
  ctx.beginPath();
  ctx.roundRect(paddingX, y, contentWidth, 36, 8);
  ctx.fill();

  ctx.fillStyle = "#64748B";
  ctx.font = "700 11px system-ui, -apple-system, sans-serif";
  ctx.fillText("ITEM / DESCRIPTION", paddingX + 16, y + 22);
  ctx.textAlign = "right";
  ctx.fillText("AMOUNT", width - paddingX - 16, y + 22);
  ctx.textAlign = "left";

  y += 44;
  data.items.forEach((item, idx) => {
    const startY = y;
    ctx.fillStyle = "#0B0D0E";
    ctx.font = "600 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(item.label, paddingX + 16, y + 16);

    ctx.textAlign = "right";
    ctx.font = "700 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(item.amount, width - paddingX - 16, y + 16);
    ctx.textAlign = "left";

    y += 24;
    if (item.description) {
      ctx.fillStyle = "#64748B";
      ctx.font = "400 12.5px system-ui, -apple-system, sans-serif";
      const lines = wrapText(ctx, item.description, contentWidth - 190);
      for (const line of lines) {
        ctx.fillText(line, paddingX + 16, y + 10);
        y += 18;
      }
    }

    y += 12;
    if (idx < data.items.length - 1) {
      ctx.strokeStyle = "#F1F5F9";
      ctx.beginPath();
      ctx.moveTo(paddingX + 12, y);
      ctx.lineTo(width - paddingX - 12, y);
      ctx.stroke();
    }
    if (y - startY < 44) y = startY + 44;
  });

  // Totals summary box
  y += 16;
  const totalsBoxHeight = 96 + feeHeight;
  ctx.fillStyle = "#F8FAFC";
  ctx.strokeStyle = "#E2E8F0";
  ctx.beginPath();
  ctx.roundRect(paddingX, y, contentWidth, totalsBoxHeight, 12);
  ctx.fill();
  ctx.stroke();

  let tY = y + 28;
  ctx.fillStyle = "#64748B";
  ctx.font = "500 13px system-ui, -apple-system, sans-serif";
  ctx.fillText("Subtotal", paddingX + 20, tY);
  ctx.textAlign = "right";
  ctx.fillStyle = "#0B0D0E";
  ctx.font = "600 13px system-ui, -apple-system, sans-serif";
  ctx.fillText(data.subtotal, width - paddingX - 20, tY);
  ctx.textAlign = "left";

  if (data.feeLabel && data.feeAmount) {
    tY += 26;
    ctx.fillStyle = "#64748B";
    ctx.font = "500 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(data.feeLabel, paddingX + 20, tY);
    ctx.textAlign = "right";
    ctx.fillStyle = "#0B0D0E";
    ctx.font = "600 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(data.feeAmount, width - paddingX - 20, tY);
    ctx.textAlign = "left";
  }

  tY += 16;
  ctx.strokeStyle = "#E2E8F0";
  ctx.beginPath();
  ctx.moveTo(paddingX + 20, tY);
  ctx.lineTo(width - paddingX - 20, tY);
  ctx.stroke();

  tY += 26;
  ctx.fillStyle = "#0B0D0E";
  ctx.font = "800 16px system-ui, -apple-system, sans-serif";
  ctx.fillText("Total Paid", paddingX + 20, tY);
  ctx.textAlign = "right";
  ctx.fillStyle = "#E8175C";
  ctx.font = "800 18px system-ui, -apple-system, sans-serif";
  ctx.fillText(data.totalAmount, width - paddingX - 20, tY);
  ctx.textAlign = "left";

  y += totalsBoxHeight + 24;

  if (data.notes) {
    ctx.fillStyle = "#FDF2F4";
    ctx.beginPath();
    ctx.roundRect(paddingX, y, contentWidth, 34 + notesLines.length * 18, 10);
    ctx.fill();

    ctx.fillStyle = "#0B0D0E";
    ctx.font = "500 12px system-ui, -apple-system, sans-serif";
    let nY = y + 24;
    for (const line of notesLines) {
      ctx.fillText(line, paddingX + 16, nY);
      nY += 18;
    }
    y += 44 + notesLines.length * 18;
  }

  // Footer
  const footerY = totalHeight - 54;
  ctx.strokeStyle = "#E2E8F0";
  ctx.beginPath();
  ctx.moveTo(paddingX, footerY - 18);
  ctx.lineTo(width - paddingX, footerY - 18);
  ctx.stroke();

  ctx.fillStyle = "#64748B";
  ctx.font = "500 11px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    "Verified by MyKostoma Escrow Protection • support@mykostoma.com",
    paddingX,
    footerY + 4
  );
  ctx.textAlign = "right";
  ctx.fillText("Thank you for choosing MyKostoma", width - paddingX, footerY + 4);
  ctx.textAlign = "left";

  return canvas;
}

function triggerDownload(dataUrl: string, filename: string): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function downloadReceiptAsPng(
  data: ReceiptDocumentData,
  filename?: string
): void {
  const canvas = renderReceiptToCanvas(data);
  const safeRef = data.referenceCode.replace(/[^a-zA-Z0-9_-]/g, "-");
  triggerDownload(
    canvas.toDataURL("image/png"),
    filename || `MyKostoma-Receipt-${safeRef}.png`
  );
}

export async function downloadReceiptAsPdf(
  data: ReceiptDocumentData,
  filename?: string
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const canvas = renderReceiptToCanvas(data);
  const imgData = canvas.toDataURL("image/png");

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 28;
  const maxWidth = pageWidth - margin * 2;
  const maxHeight = pageHeight - margin * 2;

  const ratio = Math.min(maxWidth / canvas.width, maxHeight / canvas.height);
  const renderWidth = canvas.width * ratio;
  const renderHeight = canvas.height * ratio;
  const x = (pageWidth - renderWidth) / 2;

  pdf.addImage(imgData, "PNG", x, margin, renderWidth, renderHeight);
  const safeRef = data.referenceCode.replace(/[^a-zA-Z0-9_-]/g, "-");
  pdf.save(filename || `MyKostoma-Receipt-${safeRef}.pdf`);
}
