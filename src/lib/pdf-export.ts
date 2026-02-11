/**
 * PDF Export — uses browser print dialog (window.print)
 * Most stable approach for MVP. No external dependency.
 *
 * Usage:
 *   exportToPdf("report-content-id", "ComplianceOS-Report-ProductName")
 */

export function exportToPdf(elementId: string, filename: string) {
  const element = document.getElementById(elementId);
  if (!element) return;

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    // Fallback: trigger print on current window
    window.print();
    return;
  }

  const styles = Array.from(document.styleSheets)
    .map((sheet) => {
      try {
        return Array.from(sheet.cssRules)
          .map((rule) => rule.cssText)
          .join("\n");
      } catch (_err) {
        // Cross-origin stylesheets
        if (sheet.href) {
          return `@import url("${sheet.href}");`;
        }
        return "";
      }
    })
    .join("\n");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="ko">
    <head>
      <meta charset="utf-8" />
      <title>${filename}</title>
      <style>
        ${styles}
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .no-print { display: none !important; }
          .page-break { page-break-before: always; }
        }
        @page {
          size: A4;
          margin: 20mm 15mm;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Pretendard", system-ui, sans-serif;
          color: #1e293b;
          background: white;
          padding: 0;
          margin: 0;
        }
      </style>
    </head>
    <body>
      ${element.innerHTML}
    </body>
    </html>
  `);

  printWindow.document.close();

  // Wait for styles to load
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };
}

/**
 * Alternative: Download as HTML file (works offline)
 */
export function exportToHtml(elementId: string, filename: string) {
  const element = document.getElementById(elementId);
  if (!element) return;

  const html = `
    <!DOCTYPE html>
    <html lang="ko">
    <head>
      <meta charset="utf-8" />
      <title>${filename}</title>
      <style>
        body { font-family: -apple-system, system-ui, sans-serif; color: #1e293b; max-width: 800px; margin: 40px auto; padding: 0 20px; }
        .risk-high { color: #dc2626; background: #fef2f2; padding: 2px 6px; border-radius: 4px; }
        .risk-medium { color: #d97706; background: #fffbeb; padding: 2px 6px; border-radius: 4px; }
        .risk-low { color: #16a34a; background: #f0fdf4; padding: 2px 6px; border-radius: 4px; }
        table { width: 100%; border-collapse: collapse; margin: 16px 0; }
        th, td { border: 1px solid #e2e8f0; padding: 8px 12px; text-align: left; font-size: 13px; }
        th { background: #f8fafc; font-weight: 600; }
      </style>
    </head>
    <body>${element.innerHTML}</body>
    </html>
  `;

  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
