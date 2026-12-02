import { jsPDF } from 'jspdf';
import { WaterSampleRecord } from '../types/water';
import { analyzeWaterSample } from './waterAnalysisEngine';

function formatPdfDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return parsed.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function downloadSamplePdfReport(sample: WaterSampleRecord, analystName: string): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const analysis = analyzeWaterSample({
    locationName: sample.locationName,
    waterSourceType: sample.waterSourceType,
    collectedAt: sample.collectedAt,
    ph: sample.ph,
    turbidity: sample.turbidity,
    dissolvedOxygen: sample.dissolvedOxygen,
    tds: sample.tds,
    conductivity: sample.conductivity,
    temperature: sample.temperature,
    notes: sample.notes,
  });

  // Header Banner
  doc.setFillColor(10, 37, 64);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('AquaGuard – Water Quality Analysis Report', 14, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(186, 230, 253);
  doc.text('Smart Water Quality Management System · CBSE Class 12 AI (UN SDG 6)', 14, 23);

  // Metadata Box
  let y = 44;
  doc.setTextColor(10, 37, 64);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Sample Information', 14, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Location: ${sample.locationName}`, 14, y);
  doc.text(`Water Source: ${sample.waterSourceType}`, 115, y);
  y += 5.5;
  doc.text(`Collected At: ${formatPdfDate(sample.collectedAt)}`, 14, y);
  doc.text(`Analyst: ${analystName}`, 115, y);
  y += 5.5;
  doc.text(`Sample ID: ${sample.id}`, 14, y);

  // Score & Classification Summary
  y += 10;
  const badgeColor: [number, number, number] =
    sample.classification === 'Safe'
      ? [5, 150, 105]
      : sample.classification === 'Warning'
        ? [217, 119, 6]
        : [220, 38, 38];

  doc.setFillColor(244, 248, 252);
  doc.setDrawColor(220, 232, 245);
  doc.roundedRect(14, y, 182, 22, 3, 3, 'FD');

  doc.setTextColor(10, 37, 64);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Overall Water Quality Score', 20, y + 8);
  doc.setFontSize(18);
  doc.text(`${sample.overallScore} / 100`, 20, y + 17);

  doc.setFillColor(...badgeColor);
  doc.roundedRect(146, y + 5, 42, 12, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text(sample.classification.toUpperCase(), 167, y + 12.8, { align: 'center' });

  // Parameter Table Header
  y += 32;
  doc.setTextColor(10, 37, 64);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Measured Parameters vs Reference Ranges', 14, y);
  y += 5;

  doc.setFillColor(14, 52, 96);
  doc.rect(14, y, 182, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.text('Parameter', 17, y + 5.5);
  doc.text('Reading', 72, y + 5.5);
  doc.text('Safe Reference', 105, y + 5.5);
  doc.text('Status', 148, y + 5.5);
  doc.text('Sub-Score', 174, y + 5.5);
  y += 8;

  analysis.parameterEvaluations.forEach((param, idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, 182, 8, 'F');
    }
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(param.label, 17, y + 5.3);
    doc.text(`${param.value} ${param.unit}`, 72, y + 5.3);
    doc.text(param.safeRangeText, 105, y + 5.3);

    const statusLabel =
      param.status === 'safe' ? 'Within Range' : param.status === 'warning' ? 'Attention' : 'Outside Range';
    if (param.status === 'safe') doc.setTextColor(5, 150, 105);
    else if (param.status === 'warning') doc.setTextColor(180, 83, 9);
    else doc.setTextColor(220, 38, 38);

    doc.setFont('helvetica', 'bold');
    doc.text(statusLabel, 148, y + 5.3);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.text(`${param.subScore}/100`, 176, y + 5.3);
    y += 8;
  });

  // Rule-Based AI Explanation
  y += 9;
  doc.setTextColor(10, 37, 64);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Transparent Rule-Based AI Explanation', 14, y);
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const explanationLines = doc.splitTextToSize(sample.summaryExplanation, 182);
  doc.text(explanationLines, 14, y);
  y += explanationLines.length * 4.8 + 5;

  // Recommendations
  doc.setTextColor(10, 37, 64);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Recommendations & Precautions', 14, y);
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(51, 65, 85);

  sample.recommendations.forEach((rec) => {
    const wrapped = doc.splitTextToSize(`• ${rec}`, 178);
    if (y + wrapped.length * 4.6 > 265) {
      doc.addPage();
      y = 20;
    }
    doc.text(wrapped, 16, y);
    y += wrapped.length * 4.6 + 1.5;
  });

  if (sample.notes) {
    y += 4;
    if (y > 258) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(10, 37, 64);
    doc.text('Field Notes:', 14, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    const noteLines = doc.splitTextToSize(sample.notes, 182);
    doc.text(noteLines, 14, y + 5);
  }

  // Disclaimer Footer
  doc.setDrawColor(203, 213, 225);
  doc.line(14, 274, 196, 274);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Disclaimer: Educational screening generated by AquaGuard transparent rule-based WQI engine (CBSE Class 12 AI / SDG 6).',
    14,
    279
  );
  doc.text(
    'This report does not certify drinking-water safety or replace accredited laboratory microbiological/chemical testing.',
    14,
    283.5
  );

  const safeSlug = sample.locationName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
  doc.save(`aquaguard-report-${safeSlug || 'sample'}.pdf`);
}

export function downloadSummaryPdfReport(samples: WaterSampleRecord[], analystName: string): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  doc.setFillColor(10, 37, 64);
  doc.rect(0, 0, 297, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('AquaGuard – Historical Water Quality Summary Report', 14, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(186, 230, 253);
  doc.text(
    `Generated: ${new Date().toLocaleString()} · Analyst: ${analystName} · Total Records: ${samples.length}`,
    14,
    21
  );

  const safeCount = samples.filter((s) => s.classification === 'Safe').length;
  const warnCount = samples.filter((s) => s.classification === 'Warning').length;
  const poorCount = samples.filter((s) => s.classification === 'Poor').length;
  const avgScore =
    samples.length > 0
      ? Math.round(samples.reduce((sum, s) => sum + s.overallScore, 0) / samples.length)
      : 0;

  let y = 36;
  doc.setTextColor(10, 37, 64);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(
    `Summary: Avg Score ${avgScore}/100  |  Safe: ${safeCount}  |  Warning: ${warnCount}  |  Poor: ${poorCount}`,
    14,
    y
  );

  y += 7;
  doc.setFillColor(14, 52, 96);
  doc.rect(14, y, 269, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.text('Location', 16, y + 5.5);
  doc.text('Source', 74, y + 5.5);
  doc.text('Collected', 112, y + 5.5);
  doc.text('pH', 152, y + 5.5);
  doc.text('Turb', 168, y + 5.5);
  doc.text('DO', 186, y + 5.5);
  doc.text('TDS', 202, y + 5.5);
  doc.text('EC', 220, y + 5.5);
  doc.text('Temp', 238, y + 5.5);
  doc.text('Score', 255, y + 5.5);
  doc.text('Status', 270, y + 5.5);
  y += 8;

  samples.forEach((s, idx) => {
    if (y > 186) {
      doc.addPage();
      y = 20;
    }
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, 269, 7.5, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(s.locationName.slice(0, 28), 16, y + 5);
    doc.text(s.waterSourceType.slice(0, 18), 74, y + 5);
    doc.text(formatPdfDate(s.collectedAt).slice(0, 19), 112, y + 5);
    doc.text(s.ph.toFixed(1), 152, y + 5);
    doc.text(s.turbidity.toFixed(1), 168, y + 5);
    doc.text(s.dissolvedOxygen.toFixed(1), 186, y + 5);
    doc.text(`${Math.round(s.tds)}`, 202, y + 5);
    doc.text(`${Math.round(s.conductivity)}`, 220, y + 5);
    doc.text(`${s.temperature.toFixed(1)}C`, 238, y + 5);
    doc.text(`${s.overallScore}`, 256, y + 5);
    doc.setFont('helvetica', 'bold');
    doc.text(s.classification, 270, y + 5);
    y += 7.5;
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Educational screening report generated by AquaGuard transparent rule-based WQI engine (UN SDG 6). Does not certify drinking-water safety.',
    14,
    200
  );

  doc.save('aquaguard-historical-summary.pdf');
}
