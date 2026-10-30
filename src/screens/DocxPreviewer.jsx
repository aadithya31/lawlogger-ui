import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, ImageRun,
  Packer, PageBreak, Paragraph, Table, TableCell, TableRow, TextRun, WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import {
  ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, ClipboardCopy,
  Download, Eye, FileCheck2, FileText, Filter, Gavel, Layers, Lock,
  Printer, RotateCcw, ShieldAlert, Sliders, Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthAndRBACContext';
import { fmtDate, inr } from '../data/fields';
import {
  RESOLVE_360_TEMPLATES,
  SOP_STAGES,
  VCA_DEFAULT_OFFICE_BANGALORE,
  VCA_DEFAULT_OFFICE_GURUGRAM,
  VCA_FOOTER_CONTACT_LINE,
} from '../data/resolve360Templates';
import {
  CornerBrackets, Empty, GoldPill, PageHeader, cx,
} from '../components/ui/primitives';

export const DOCX_TEMPLATES = RESOLVE_360_TEMPLATES;

const ZOOM_LEVELS = [
  { label: '75%', scale: 0.75 },
  { label: '100%', scale: 1 },
  { label: '125%', scale: 1.25 },
];

async function fetchHeaderImageBytes() {
  try {
    const res = await fetch('/vca-header.png');
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

/**
 * Generates a real Word (.docx) binary blob from the selected Resolve 360 template and live form values.
 */
async function buildRealDocxBlob(template, pages, values) {
  const headerImgBytes = template.hasLetterhead ? await fetchHeaderImageBytes() : null;
  const children = [];

  pages.forEach((page, pageIdx) => {
    if (pageIdx > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }

    // Header letterhead on each page for VC & Associates templates
    if (template.hasLetterhead) {
      if (headerImgBytes) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              new ImageRun({
                data: headerImgBytes,
                transformation: { width: 280, height: 51 },
                type: 'png',
              }),
            ],
          }),
        );
      } else {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: 'VC & ASSOCIATES',
                bold: true,
                size: 32,
                color: '1D4ED8',
                font: 'Calibri',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: 'Advocates | Consultants',
                size: 20,
                color: '333333',
                font: 'Calibri',
              }),
            ],
          }),
        );
      }
    }

    for (const block of page.blocks) {
      if (block.type === 'metaLine') {
        const lines = String(block.text || '').split('\n');
        for (const ln of lines) {
          children.push(
            new Paragraph({
              spacing: { after: 100 },
              children: [new TextRun({ text: ln, bold: true, size: 22, font: 'Calibri' })],
            }),
          );
        }
      } else if (block.type === 'addressee') {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 140 },
            children: (block.lines || []).flatMap((ln, idx) => [
              ...(idx > 0 ? [new TextRun({ break: 1 })] : []),
              new TextRun({
                text: ln,
                bold: idx === 0 || idx === 2,
                size: 22,
                font: 'Calibri',
              }),
            ]),
          }),
        );
      } else if (block.type === 'subject') {
        children.push(
          new Paragraph({
            spacing: { before: 140, after: 160 },
            children: [
              new TextRun({
                text: block.text,
                bold: true,
                underline: {},
                size: 22,
                font: 'Calibri',
              }),
            ],
          }),
        );
      } else if (block.type === 'referenceBlock') {
        if (block.title) {
          children.push(
            new Paragraph({
              spacing: { before: 100, after: 60 },
              children: [new TextRun({ text: block.title, bold: true, size: 22, font: 'Calibri' })],
            }),
          );
        }
        const cellMake = (txt, isBold = false) =>
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
              bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
              left: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
              right: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
            },
            children: [
              new Paragraph({
                spacing: { before: 40, after: 40 },
                children: [new TextRun({ text: String(txt || '—'), bold: isBold, size: 20, font: 'Calibri' })],
              }),
            ],
          });
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: (block.items || []).map(
              (it) => new TableRow({ children: [cellMake(it.label, true), cellMake(it.value, false)] }),
            ),
          }),
        );
      } else if (block.type === 'salutation') {
        children.push(
          new Paragraph({
            spacing: { before: 160, after: 120 },
            children: [new TextRun({ text: block.text, bold: true, size: 22, font: 'Calibri' })],
          }),
        );
      } else if (block.type === 'sectionHeading') {
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_3,
            spacing: { before: 180, after: 80 },
            children: [new TextRun({ text: block.text, bold: true, size: 23, font: 'Calibri' })],
          }),
        );
      } else if (block.type === 'paragraph') {
        const lines = String(block.text || '').split('\n');
        children.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 140 },
            children: lines.flatMap((ln, idx) => [
              ...(idx > 0 ? [new TextRun({ break: 1 })] : []),
              new TextRun({ text: ln, size: 22, font: 'Calibri' }),
            ]),
          }),
        );
      } else if (block.type === 'highlightBox') {
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 120 },
            children: [
              new TextRun({ text: block.title, bold: true, size: 22, font: 'Calibri' }),
              ...(block.lines || []).flatMap((ln) => [
                new TextRun({ break: 1 }),
                new TextRun({ text: ln, size: 21, font: 'Calibri' }),
              ]),
            ],
          }),
        );
      } else if (block.type === 'bulletList') {
        for (const item of block.items || []) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { after: 80 },
              indent: { left: 360 },
              children: [new TextRun({ text: `• ${item}`, size: 21, font: 'Calibri' })],
            }),
          );
        }
      } else if (block.type === 'numberedList') {
        (block.items || []).forEach((item, idx) => {
          children.push(
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { after: 110 },
              children: [
                new TextRun({ text: `${idx + 1}. `, bold: true, size: 21, font: 'Calibri' }),
                new TextRun({ text: item, size: 21, font: 'Calibri' }),
              ],
            }),
          );
        });
      } else if (block.type === 'checkboxGrid') {
        if (block.title) {
          children.push(
            new Paragraph({
              spacing: { before: 80, after: 60 },
              children: [new TextRun({ text: block.title, bold: true, size: 21, font: 'Calibri' })],
            }),
          );
        }
        for (const item of block.items || []) {
          children.push(
            new Paragraph({
              spacing: { after: 50 },
              indent: { left: 240 },
              children: [
                new TextRun({
                  text: `${item.checked ? '☑' : '☐'} ${item.label}`,
                  bold: item.checked,
                  size: 21,
                  font: 'Calibri',
                }),
              ],
            }),
          );
        }
      } else if (block.type === 'signOff') {
        children.push(
          new Paragraph({
            spacing: { before: 240, after: 120 },
            children: (block.lines || []).flatMap((ln, idx) => [
              ...(idx > 0 ? [new TextRun({ break: 1 })] : []),
              new TextRun({
                text: ln,
                bold: idx <= 2,
                size: 22,
                font: 'Calibri',
              }),
            ]),
          }),
        );
      }
    }
  });

  const footerChildren = [];
  if (template.footerType !== 'NONE') {
    footerChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: VCA_FOOTER_CONTACT_LINE,
            bold: true,
            size: 17,
            color: '444444',
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: `Address: ${VCA_DEFAULT_OFFICE_GURUGRAM}`,
            size: 16,
            color: '555555',
            font: 'Calibri',
          }),
        ],
      }),
    );
    if (template.footerType === 'TWO_CITIES') {
      footerChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: VCA_DEFAULT_OFFICE_BANGALORE,
              size: 16,
              color: '555555',
              font: 'Calibri',
            }),
          ],
        }),
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        footers:
          footerChildren.length > 0
            ? { default: new Footer({ children: footerChildren }) }
            : undefined,
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

/**
 * Opens a formatted A4 print / Save-as-PDF window for the active template.
 */
function exportPopulatedPdf(template, pages, caseNo) {
  const win = window.open('', '_blank', 'width=900,height=1100');
  if (!win) {
    window.print();
    return;
  }

  const escapeHtml = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const renderBlockHtml = (b) => {
    if (b.type === 'metaLine') {
      return `<div class="meta-line">${escapeHtml(b.text).replace(/\n/g, '<br/>')}</div>`;
    }
    if (b.type === 'addressee') {
      return `<div class="addressee">${(b.lines || []).map((l, i) => `<div class="${i === 0 || i === 2 ? 'bold' : ''}">${escapeHtml(l)}</div>`).join('')}</div>`;
    }
    if (b.type === 'subject') {
      return `<div class="subject">${escapeHtml(b.text)}</div>`;
    }
    if (b.type === 'referenceBlock') {
      return `
        ${b.title ? `<div class="ref-title">${escapeHtml(b.title)}</div>` : ''}
        <table class="ref-table">
          <tbody>
            ${(b.items || [])
              .map(
                (it) =>
                  `<tr><td class="ref-lbl">${escapeHtml(it.label)}</td><td class="ref-val">${escapeHtml(it.value)}</td></tr>`,
              )
              .join('')}
          </tbody>
        </table>
      `;
    }
    if (b.type === 'salutation') {
      return `<div class="salutation">${escapeHtml(b.text)}</div>`;
    }
    if (b.type === 'sectionHeading') {
      return `<h3 class="sec-heading">${escapeHtml(b.text)}</h3>`;
    }
    if (b.type === 'paragraph') {
      return `<p class="body-p">${escapeHtml(b.text).replace(/\n/g, '<br/>')}</p>`;
    }
    if (b.type === 'highlightBox') {
      return `
        <div class="highlight-box">
          <div class="bold">${escapeHtml(b.title)}</div>
          ${(b.lines || []).map((l) => `<div>${escapeHtml(l)}</div>`).join('')}
        </div>
      `;
    }
    if (b.type === 'bulletList') {
      return `<ul class="list-ul">${(b.items || []).map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`;
    }
    if (b.type === 'numberedList') {
      return `<ol class="list-ol">${(b.items || []).map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ol>`;
    }
    if (b.type === 'checkboxGrid') {
      return `
        <div class="chk-grid-wrap">
          ${b.title ? `<div class="bold" style="margin-bottom:6px">${escapeHtml(b.title)}</div>` : ''}
          <div class="chk-grid">
            ${(b.items || [])
              .map(
                (it) =>
                  `<div class="chk-item ${it.checked ? 'bold' : ''}">${it.checked ? '☑' : '☐'} ${escapeHtml(it.label)}</div>`,
              )
              .join('')}
          </div>
        </div>
      `;
    }
    if (b.type === 'signOff') {
      return `<div class="sign-off">${(b.lines || []).map((l, i) => `<div class="${i <= 2 ? 'bold' : ''}">${escapeHtml(l)}</div>`).join('')}</div>`;
    }
    return '';
  };

  const footerHtml =
    template.footerType === 'NONE'
      ? ''
      : `
        <footer class="doc-footer">
          <div class="bold">${escapeHtml(VCA_FOOTER_CONTACT_LINE)}</div>
          <div>Address: ${escapeHtml(VCA_DEFAULT_OFFICE_GURUGRAM)}</div>
          ${template.footerType === 'TWO_CITIES' ? `<div>${escapeHtml(VCA_DEFAULT_OFFICE_BANGALORE)}</div>` : ''}
        </footer>
      `;

  const pagesHtml = pages
    .map(
      (p, idx) => `
      <section class="a4-page ${idx > 0 ? 'page-break' : ''}">
        <div>
          ${
            template.hasLetterhead
              ? `<header class="doc-header"><img src="${window.location.origin}/vca-header.png" alt="VC & Associates" class="header-logo" /></header>`
              : ''
          }
          <div class="doc-body">
            ${p.blocks.map(renderBlockHtml).join('\n')}
          </div>
        </div>
        ${footerHtml}
      </section>
    `,
    )
    .join('\n');

  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(caseNo)} — ${escapeHtml(template.filename)}</title>
  <style>
    @page { size: A4; margin: 16mm 18mm; }
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; color: #111; margin: 0; padding: 0; background: #fff; font-size: 11pt; line-height: 1.55; }
    .a4-page { min-height: 255mm; display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; padding: 4mm 2mm; }
    .page-break { page-break-before: always; }
    .doc-header { text-align: center; padding-bottom: 12px; margin-bottom: 16px; border-bottom: 1.5px solid #1d4ed8; }
    .header-logo { max-width: 290px; height: auto; }
    .meta-line { font-weight: 600; margin-bottom: 10px; }
    .addressee { margin: 10px 0 14px; }
    .subject { font-weight: 700; text-decoration: underline; margin: 14px 0; }
    .ref-title { font-weight: 700; margin-top: 8px; margin-bottom: 4px; }
    .ref-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 10.5pt; }
    .ref-table td { border: 1px solid #bbb; padding: 5px 8px; }
    .ref-lbl { font-weight: 700; width: 38%; background: #f8f8f8; }
    .salutation { font-weight: 700; margin: 12px 0 8px; }
    .sec-heading { font-size: 11.5pt; font-weight: 700; margin: 14px 0 6px; color: #111; }
    .body-p { text-align: justify; margin: 0 0 10px; }
    .highlight-box { border: 1px solid #bbb; background: #f9fafb; padding: 8px 12px; margin: 10px 0; }
    .list-ul, .list-ol { margin: 6px 0 12px 22px; padding: 0; }
    .list-ul li, .list-ol li { margin-bottom: 6px; text-align: justify; }
    .chk-grid-wrap { border: 1px solid #ccc; padding: 8px 12px; margin: 10px 0; }
    .chk-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 12px; font-size: 10pt; }
    .sign-off { margin-top: 22px; line-height: 1.6; }
    .doc-footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid #999; text-align: center; font-size: 8.5pt; color: #444; }
    .bold { font-weight: 700; }
  </style>
</head>
<body>
  ${pagesHtml}
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`);
  win.document.close();
}

export default function DocxPreviewer() {
  const nav = useNavigate();
  const { caseId: paramCaseId } = useParams();
  const [searchParams] = useSearchParams();
  const queryCaseId = searchParams.get('caseId');

  const {
    visibleCases, user, role, userById, logDownload, updateCase, can, toast,
  } = useAuth();

  const [selectedCaseId, setSelectedCaseId] = useState(
    () => paramCaseId || queryCaseId || visibleCases[0]?.id || '',
  );
  const [stageFilter, setStageFilter] = useState('ALL');
  const [templateId, setTemplateId] = useState(RESOLVE_360_TEMPLATES[0].id);
  const [zoom, setZoom] = useState(1);
  const [pageView, setPageView] = useState('ALL');
  const [downloading, setDownloading] = useState(false);
  const [lastAlertBanner, setLastAlertBanner] = useState(null);
  const [showSopContext, setShowSopContext] = useState(false);

  const selectedCase = useMemo(
    () => visibleCases.find((c) => c.id === selectedCaseId) || visibleCases[0] || null,
    [visibleCases, selectedCaseId],
  );

  const filteredTemplates = useMemo(() => {
    if (stageFilter === 'ALL') return RESOLVE_360_TEMPLATES;
    return RESOLVE_360_TEMPLATES.filter((t) => t.sopStage === stageFilter);
  }, [stageFilter]);

  const activeTemplate = useMemo(
    () => RESOLVE_360_TEMPLATES.find((t) => t.id === templateId) || RESOLVE_360_TEMPLATES[0],
    [templateId],
  );

  const leadSenior = useMemo(() => {
    if (!selectedCase) return user;
    return selectedCase.team?.seniorIds?.map((id) => userById(id)).find(Boolean) || user;
  }, [selectedCase, userById, user]);

  // Dynamic Form Values for the selected template
  const [formValues, setFormValues] = useState(() =>
    activeTemplate.getDefaultValues(selectedCase, leadSenior),
  );

  // Re-initialize form values whenever the active template or selected case changes
  useEffect(() => {
    if (selectedCase && activeTemplate) {
      setFormValues(activeTemplate.getDefaultValues(selectedCase, leadSenior));
      setPageView('ALL');
    }
  }, [selectedCase, activeTemplate, leadSenior]);

  const pages = useMemo(
    () => activeTemplate.buildPages(formValues),
    [activeTemplate, formValues],
  );

  const totalPages = pages.length;

  if (!selectedCase) {
    return (
      <div>
        <PageHeader
          code="MODULE 05 // RESOLVE 360 13-TEMPLATE ENGINE & PREVIEWER"
          title="Resolve 360 Document Generation, Live Preview & Export Engine"
          subtitle="No accessible cases in your current RBAC pool."
        />
        <Empty
          icon={FileText}
          title="No Accessible Loan Settlement Cases"
          body="Your current role pool has no cases assigned. Switch roles or ask a Managing Partner to assign a case."
        />
      </div>
    );
  }

  const handleStageSelect = (nextStage) => {
    setStageFilter(nextStage);
    if (nextStage !== 'ALL') {
      const firstInStage = RESOLVE_360_TEMPLATES.find((t) => t.sopStage === nextStage);
      if (firstInStage && activeTemplate.sopStage !== nextStage) {
        setTemplateId(firstInStage.id);
      }
    }
  };

  const handleFieldChange = (key, val) => {
    setFormValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleResetDefaults = () => {
    setFormValues(activeTemplate.getDefaultValues(selectedCase, leadSenior));
    toast({
      title: 'Variables Reset to Case Defaults',
      body: `Re-populated ${activeTemplate.shortLabel} from ${selectedCase.caseNo} (${selectedCase.client.name}).`,
    });
  };

  const handleSyncToCase = () => {
    if (!can('case.editDirect') && !can('case.editViaApproval')) return;
    const nextCase = structuredClone(selectedCase);
    if (formValues.defermentReason) {
      nextCase.sop = { ...(nextCase.sop || {}), defermentReason: formValues.defermentReason };
    }
    if (formValues.defermentDetails) {
      nextCase.sop = { ...(nextCase.sop || {}), defermentDetails: formValues.defermentDetails };
    }
    if (formValues.preferredLocation) {
      nextCase.sop = { ...(nextCase.sop || {}), preferredLocation: formValues.preferredLocation };
    }
    if (formValues.parentOrSpouseName) {
      nextCase.sop = { ...(nextCase.sop || {}), parentOrSpouseName: formValues.parentOrSpouseName };
    }
    if (formValues.familyMemberDetails) {
      nextCase.sop = { ...(nextCase.sop || {}), familyMembers: formValues.familyMemberDetails };
    }
    const res = updateCase(selectedCase.id, nextCase, {
      finalize: false,
      summary: `Synced Resolve 360 SOP variables from ${activeTemplate.shortLabel}`,
    });
    if (res.ok) {
      toast({
        title: res.pending ? 'SOP Variable Sync Queued for Approval' : 'SOP Variables Saved to Case',
        body: `Updated Resolve 360 SOP profile for ${selectedCase.caseNo}.`,
      });
    } else {
      toast({
        title: 'Already In Sync',
        body: 'Case SOP fields already match the current template inputs.',
      });
    }
  };

  const handleCopyWhatsAppAnnexure = (kind) => {
    let text = '';
    if (kind === 'ANNEXURE_A') {
      text = `Welcome to Resolve 360! 🌟\n\nDear ${selectedCase.client.name},\nWe are delighted to welcome you to the Resolve 360 family. Thank you for trusting us to be your partner in managing and resolving your loan & credit card challenges.\n✅ Your journey toward a stress-free and legally protected financial life begins today.\n✅ Our team will ensure you receive the right guidance, support, and protection at every step.\n✅ Together, we'll work toward achieving the best possible settlements with complete transparency.\nIf you ever have any queries or need assistance, feel free to reach out here—our team is always ready to help.\nOnce again, welcome aboard, and thank you for choosing Resolve 360! 🙏✨`;
    } else {
      text = `MESSAGE 1: Mr./Ms. ${selectedCase.client.name} ji\nIntroducing Your Dedicated Legal Contacts\nYour Advocate will be: ${leadSenior?.name || 'Adv. Vipin Choudhary'} (+91 90356 73295)\nAny further discussions: ${selectedCase.sop?.furtherContact || 'Nischal (Settlement Officer) — +91 90356 73295'}\nPlease feel free to connect with them directly for any assistance.\n\nMESSAGE 2: Hello Team,\nThis is to inform you that Mr./Ms. ${selectedCase.client.name} has explained the reasons for the non-payment of EMIs:\n----------------------------------------------\nAs per ${selectedCase.client.name}: ${selectedCase.sop?.defermentReason || formValues.defermentReason || 'Financial hardship'}\n-------------------\nPreferred Location: ${selectedCase.sop?.preferredLocation || formValues.preferredLocation || 'N/A'}\n------------------------------------\nFamily Members of ${selectedCase.client.name}:\n${selectedCase.sop?.familyMembers || 'N/A'}\n----------------------------------------------\nPlease draft their intimation and preferred location.`;
    }
    navigator.clipboard?.writeText(text).catch(() => {});
    toast({
      title: kind === 'ANNEXURE_A' ? 'Copied SOP Step 4 Welcome Message' : 'Copied SOP Step 5 Group Intro & Deferment Brief',
      body: 'Ready to paste into the client WhatsApp group.',
    });
  };

  const handleDownloadDocx = async () => {
    if (!selectedCase) return;
    setDownloading(true);
    const filename = activeTemplate.filename;

    try {
      const blob = await buildRealDocxBlob(activeTemplate, pages, formValues);
      const safeCase = selectedCase.caseNo.replace(/\//g, '-');
      saveAs(blob, `${safeCase}_${filename}`);
    } catch {
      const fallbackBlob = new Blob(
        [
          `${activeTemplate.title}\nCase: ${selectedCase.caseNo}\nClient: ${formValues.clientName || selectedCase.client.name}\nBank: ${formValues.bankName || selectedCase.lender.bank}\nLAN: ${formValues.loanAccountNo || selectedCase.loan.accountNo}\n`,
        ],
        { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
      );
      saveAs(fallbackBlob, filename);
    }

    logDownload(selectedCase.id, filename);

    setLastAlertBanner({
      filename,
      format: 'DOCX',
      actorName: user?.name,
      role,
      caseNo: selectedCase.caseNo,
      ts: new Date().toLocaleTimeString(),
    });
    setDownloading(false);
  };

  const handleDownloadPdf = () => {
    if (!selectedCase) return;
    const pdfFilename = activeTemplate.filename.replace(/\.docx$/i, '.pdf');
    exportPopulatedPdf(activeTemplate, pages, selectedCase.caseNo);
    logDownload(selectedCase.id, pdfFilename);
    setLastAlertBanner({
      filename: pdfFilename,
      format: 'PDF',
      actorName: user?.name,
      role,
      caseNo: selectedCase.caseNo,
      ts: new Date().toLocaleTimeString(),
    });
  };

  const textAndAreaFields = activeTemplate.fields.filter((f) => f.type !== 'checkbox');
  const checkboxFields = activeTemplate.fields.filter((f) => f.type === 'checkbox');

  return (
    <div className="space-y-6">
      <PageHeader
        code="MODULE 05 // RESOLVE 360 13-TEMPLATE ENGINE & LIVE PREVIEWER"
        title="Resolve 360 Document Generation, Preview & Export Engine"
        subtitle="Select from the 13 official Resolve 360 Post-Sales SOP templates, customize template-specific variables in real time, inspect the exact formatted A4 preview, and export as DOCX or PDF."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSopContext((s) => !s)}
              className="btn-ghost h-9 px-3 text-[10px]"
            >
              <Layers size={13} /> {showSopContext ? 'Hide SOP Workflow Context' : 'Resolve 360 SOP Context (Steps 1–12)'}
            </button>
            <button
              type="button"
              onClick={() => nav('/home')}
              className="btn-ghost h-9 px-3 text-[10px]"
            >
              <ArrowLeft size={13} /> Terminal Home
            </button>
            <button
              type="button"
              onClick={() => nav(`/cases?caseId=${selectedCase.id}`)}
              className="btn-gold h-9 px-3 text-[10px]"
            >
              Edit Case &amp; SOP Data (Screen 6)
            </button>
          </div>
        }
      />

      {/* Security Alert Confirmation Banner when Download is clicked */}
      {lastAlertBanner && (
        <div
          role="alert"
          id="docx-security-alert-banner"
          className="panel p-4 border-l-[3px] border-l-[#B4472F] dark:border-l-[#D25A3E] bg-[#FCF1EC] dark:bg-[#1F0E0B] flex items-start justify-between gap-4 animate-rise"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert size={18} className="text-[#B4472F] dark:text-[#E58A6F] mt-0.5 shrink-0" />
            <div>
              <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#9A3A22] dark:text-[#E58A6F]">
                MANDATORY SECURITY HOOK TRIGGERED · AUDIT_LOGGED (DOCUMENT_DOWNLOAD · {lastAlertBanner.format})
              </div>
              <div className="text-[13px] font-bold text-[#181210] dark:text-[#F4EFE6] mt-0.5">
                SECURITY ALERT: Document {lastAlertBanner.filename} downloaded by {lastAlertBanner.actorName} ({lastAlertBanner.role})
              </div>
              <div className="font-mono text-[11px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">
                Dispatched to Managing Director / Managing Partner Notification Bell &amp; Enclave Audit Logger ({lastAlertBanner.caseNo} · {lastAlertBanner.ts}).
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLastAlertBanner(null)}
            className="font-mono text-[10px] uppercase text-[#9A3A22] dark:text-[#E58A6F] hover:underline shrink-0"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* Collapsible Resolve 360 Background SOP Operational Context (Steps 1–12 + Annexures A, B & D) */}
      {showSopContext && (
        <section className="panel p-5 border-l-[3px] border-l-[#18795B] dark:border-l-[#4CC39A] space-y-4 animate-rise">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <GoldPill>RESOLVE 360 POST-SALES SOP · BACKGROUND OPERATIONAL FLOW</GoldPill>
                <span className="font-mono text-[10px] text-[#18795B] dark:text-[#4CC39A]">
                  12-STEP WORKFLOW · ANNEXURES A, B &amp; D
                </span>
              </div>
              <h3 className="text-[15px] font-bold mt-1.5">
                Active Mandate SOP Flow: {selectedCase.client.name} ({selectedCase.caseNo})
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyWhatsAppAnnexure('ANNEXURE_A')}
                className="btn-ghost h-8 px-3 text-[10px]"
              >
                <ClipboardCopy size={12} /> Copy Step 4 Welcome Msg (Annexure A)
              </button>
              <button
                type="button"
                onClick={() => handleCopyWhatsAppAnnexure('ANNEXURE_B')}
                className="btn-gold h-8 px-3 text-[10px]"
              >
                <ClipboardCopy size={12} /> Copy Step 5 Legal Intro &amp; Deferment Msg (Annexure B)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12px]">
            <div className="subpanel p-3.5 space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase text-[#B5893D] dark:text-[#C89D4F]">
                Steps 1–5 · Onboarding &amp; Group Setup
              </div>
              <div><strong>KYC:</strong> PAN {selectedCase.client.pan} · Aadhaar {selectedCase.client.aadhaar ? `XXXX-XXXX-${selectedCase.client.aadhaar}` : 'Redacted'}</div>
              <div><strong>Onboarding Fee:</strong> {selectedCase.sop?.onboardingFee || '₹ 2,999/- Paid'}</div>
              <div><strong>Security Cheques:</strong> {selectedCase.sop?.securityCheques || '2 Security PDCs Recorded'}</div>
              <div><strong>Assigned Advocate:</strong> {leadSenior?.name || 'Adv. Vipin Choudhary'}</div>
              <div><strong>Further Contact:</strong> {selectedCase.sop?.furtherContact || 'Nischal (Settlement Officer)'}</div>
            </div>

            <div className="subpanel p-3.5 space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase text-[#18795B] dark:text-[#4CC39A]">
                Steps 6–9 · Deferment &amp; Intimations
              </div>
              <div><strong>Step 6 Deferment Reason:</strong> {selectedCase.sop?.defermentReason || 'Recorded in Case File'}</div>
              <div><strong>Preferred Location:</strong> {selectedCase.sop?.preferredLocation || selectedCase.client.address}</div>
              <div><strong>Step 8:</strong> Client sends Templates #1 &amp; #2 from registered email ({selectedCase.client.email})</div>
              <div><strong>Step 9 (+1 Week):</strong> Legal team sends Templates #3 &amp; #4 on VC &amp; Associates letterhead</div>
            </div>

            <div className="subpanel p-3.5 space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase text-[#9A3A22] dark:text-[#E58A6F]">
                Steps 10–12 · Call Forwarding &amp; Escalations
              </div>
              <div><strong>Call Forwarding (Step 10):</strong> {selectedCase.sop?.callForwardingNo || '+91 90356 73295'}</div>
              <div><strong>Family Protected (Annexure B):</strong> {selectedCase.sop?.familyMembers || 'Recorded'}</div>
              <div><strong>Steps 11–12 Templates (#5–#13):</strong> C&amp;D Harassment, Family Declaration, Demand/Recall Replies, Sec 21 Arbitration, ODR Violation, Unauthorized Payments, Detailed OTS Proposal</div>
            </div>
          </div>

          {/* Annexure D: Bank-Wise Loan Details Table */}
          <div className="pt-2">
            <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E655F] dark:text-[#9E9289] mb-1.5">
              SOP Step 7 · Annexure D — Client Bank-Wise Loan Details Table
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-[#DED6C6] dark:border-[#2C201C] text-[11px] font-mono">
                <thead>
                  <tr className="bg-[#F7F4EC] dark:bg-[#140D0B] text-left">
                    <th className="py-1.5 px-3 border border-[#DED6C6] dark:border-[#2C201C]">Name of Bank</th>
                    <th className="py-1.5 px-3 border border-[#DED6C6] dark:border-[#2C201C]">Bank Account / Loan Account No.</th>
                    <th className="py-1.5 px-3 border border-[#DED6C6] dark:border-[#2C201C]">Type of Loan (Personal Loan / Credit Card / Other)</th>
                    <th className="py-1.5 px-3 border border-[#DED6C6] dark:border-[#2C201C]">Total Outstanding Amount</th>
                    <th className="py-1.5 px-3 border border-[#DED6C6] dark:border-[#2C201C]">Borrower / Co-Borrower</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-white dark:bg-[#18100E]">
                    <td className="py-1.5 px-3 border border-[#DED6C6] dark:border-[#2C201C] font-bold">{selectedCase.lender.bank} ({selectedCase.lender.branch})</td>
                    <td className="py-1.5 px-3 border border-[#DED6C6] dark:border-[#2C201C]">{selectedCase.loan.accountNo}</td>
                    <td className="py-1.5 px-3 border border-[#DED6C6] dark:border-[#2C201C]">{selectedCase.loan.type}</td>
                    <td className="py-1.5 px-3 border border-[#DED6C6] dark:border-[#2C201C] font-bold">{inr(selectedCase.loan.outstanding)}</td>
                    <td className="py-1.5 px-3 border border-[#DED6C6] dark:border-[#2C201C]">{selectedCase.client.name} ({selectedCase.client.signatory || 'Primary Borrower'})</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Top Control Bar: Case Selector, SOP Stage Filter, 13-Template Dropdown, Zoom & Export Buttons */}
      <div className="panel p-4 space-y-4">
        {/* Stage Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFEAE1] dark:border-[#261B18]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E655F] dark:text-[#9E9289] mr-1 flex items-center gap-1">
              <Filter size={11} /> SOP Workflow Stage:
            </span>
            {SOP_STAGES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => handleStageSelect(st.id)}
                className={cx(
                  'h-7 px-2.5 font-mono text-[10px] tracking-[0.1em] uppercase border transition-colors',
                  stageFilter === st.id
                    ? 'bg-[#18110F] text-white border-[#18110F] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:border-[#F4EFE6] font-bold'
                    : 'bg-[#F7F5F0] text-[#5A5048] border-[#DED6C6] hover:border-[#C59B52] dark:bg-[#140D0B] dark:text-[#9E9289] dark:border-[#2C201C]',
                )}
              >
                {st.shortLabel}
              </button>
            ))}
          </div>

          <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#18795B] dark:text-[#4CC39A] font-bold">
            {activeTemplate.sopStageLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          {/* 1. Active Case Selector */}
          <div className="lg:col-span-3">
            <label htmlFor="docx-case-select" className="lbl !text-[10px] block mb-1.5">
              1. Active Client / Mandate ({visibleCases.length} in Pool)
            </label>
            <select
              id="docx-case-select"
              value={selectedCase.id}
              onChange={(e) => setSelectedCaseId(e.target.value)}
              className="field h-10 text-[12px] bg-white dark:bg-[#140D0B]"
            >
              {visibleCases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.caseNo} — {c.client.name} ({c.lender.bank})
                </option>
              ))}
            </select>
          </div>

          {/* 2. 13-Template Selector Dropdown */}
          <div className="lg:col-span-5">
            <label htmlFor="docx-template-select" className="lbl !text-[10px] block mb-1.5">
              2. Resolve 360 Official Document Template ({filteredTemplates.length} of 13 Shown)
            </label>
            <select
              id="docx-template-select"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              className="field h-10 text-[12px] bg-white dark:bg-[#140D0B] font-semibold"
            >
              {SOP_STAGES.filter((s) => s.id !== 'ALL' && (stageFilter === 'ALL' || stageFilter === s.id)).map((stage) => (
                <optgroup key={stage.id} label={stage.title}>
                  {RESOLVE_360_TEMPLATES.filter((t) => t.sopStage === stage.id).map((t) => (
                    <option key={t.id} value={t.id}>
                      #{String(t.number).padStart(2, '0')} · {t.title} ({t.filename})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* 3. Zoom, Page Switcher & Download Buttons (DOCX + PDF) */}
          <div className="lg:col-span-4 flex flex-wrap items-center justify-end gap-2">
            {/* Zoom Controls */}
            <div className="inline-flex border border-[#DED6C6] dark:border-[#2C201C] bg-[#F7F5F0] dark:bg-[#140D0B]">
              {ZOOM_LEVELS.map((z) => (
                <button
                  key={z.label}
                  type="button"
                  id={`zoom-${z.label.replace('%', '')}`}
                  onClick={() => setZoom(z.scale)}
                  className={cx(
                    'h-10 px-2 font-mono text-[10px] tracking-[0.1em] transition-colors',
                    zoom === z.scale
                      ? 'bg-[#18110F] text-white dark:bg-[#F4EFE6] dark:text-[#18110F] font-bold'
                      : 'text-[#6E655F] hover:text-[#181210] dark:text-[#9E9289] dark:hover:text-[#F4EFE6]',
                  )}
                >
                  {z.label}
                </button>
              ))}
            </div>

            {/* Page Counter / Switcher */}
            <div className="inline-flex items-center border border-[#DED6C6] dark:border-[#2C201C] bg-white dark:bg-[#140D0B] h-10 px-2 gap-1">
              <button
                type="button"
                onClick={() =>
                  setPageView((p) => (p === 'ALL' ? 1 : p > 1 ? p - 1 : 'ALL'))
                }
                className="text-[#8C7A6B] hover:text-[#181210] dark:hover:text-[#F4EFE6]"
                title="Previous Page View"
              >
                <ChevronLeft size={14} />
              </button>
              <span id="docx-page-counter" className="font-mono text-[10px] tracking-[0.1em] uppercase whitespace-nowrap">
                {pageView === 'ALL'
                  ? `PAGE 1–${totalPages} / ${totalPages}`
                  : `PAGE ${pageView} / ${totalPages}`}
              </span>
              <button
                type="button"
                onClick={() =>
                  setPageView((p) => (p === 'ALL' ? 1 : p < totalPages ? p + 1 : 'ALL'))
                }
                className="text-[#8C7A6B] hover:text-[#181210] dark:hover:text-[#F4EFE6]"
                title="Next Page View"
              >
                <ChevronRight size={14} />
              </button>
            </div>

            {/* Export PDF Button */}
            <button
              type="button"
              id="btn-download-pdf"
              onClick={handleDownloadPdf}
              className="btn-ghost h-10 px-3 text-[11px] border-[#18795B] text-[#18795B] hover:bg-[#EFFAF5] dark:border-[#4CC39A] dark:text-[#4CC39A]"
              title="Export / Print Populated A4 PDF"
            >
              <Printer size={14} />
              EXPORT PDF
            </button>

            {/* Prominent DOWNLOAD DOCX Button */}
            <button
              type="button"
              id="btn-download-docx"
              disabled={downloading}
              onClick={handleDownloadDocx}
              className="btn-primary h-10 px-3.5 text-[11px] bg-[#B5893D] hover:bg-[#9E7531] text-white dark:bg-[#C89D4F] dark:text-[#18110F] dark:hover:bg-[#DAB164] shadow-md"
            >
              <Download size={14} />
              {downloading ? 'Compiling…' : 'DOWNLOAD DOCX'}
            </button>
          </div>
        </div>

        {/* 13-Template Quick Selector Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFEAE1] dark:border-[#261B18]">
          <div className="flex flex-wrap items-center gap-1.5">
            {filteredTemplates.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplateId(t.id)}
                className={cx(
                  'px-2.5 py-1 border font-mono text-[10px] tracking-[0.08em] flex items-center gap-1.5 transition-colors',
                  templateId === t.id
                    ? 'border-[#C59B52] bg-[#FBF5E8] text-[#7A5A22] font-bold dark:border-[#C89D4F] dark:bg-[#1F1610] dark:text-[#C89D4F]'
                    : 'border-[#E0D8C8] bg-white text-[#6E655F] hover:border-[#C59B52] dark:border-[#2C201C] dark:bg-[#140D0B] dark:text-[#9E9289]',
                )}
              >
                <FileText size={11} />
                {t.shortLabel}
              </button>
            ))}
          </div>

          <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#9A5B0E] dark:text-[#F0A548] flex items-center gap-1.5">
            <Lock size={11} /> {activeTemplate.hasLetterhead ? 'VC & Associates Official Letterhead' : 'Client Registered Email Draft (No Letterhead)'} · Export Alerts MP
          </span>
        </div>
      </div>

      {/* Main Split Workspace: Left = Dynamic Template Variable Inputs | Right = Live Formatted A4 Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* ==================== LEFT COLUMN: DYNAMIC VARIABLE FORM ==================== */}
        <aside className="xl:col-span-4 panel p-5 space-y-4 xl:sticky xl:top-6 max-h-[calc(100vh-48px)] overflow-y-auto">
          <div className="flex items-start justify-between gap-2 border-b border-[#EFEAE1] dark:border-[#261B18] pb-3">
            <div>
              <div className="flex items-center gap-1.5">
                <Sliders size={13} className="text-[#B5893D] dark:text-[#C89D4F]" />
                <span className="lbl !text-[10px]">
                  3. Dynamic Template Variables ({activeTemplate.fields.length})
                </span>
              </div>
              <h3 className="text-[14px] font-bold text-[#181210] dark:text-[#F4EFE6] mt-1">
                {activeTemplate.shortLabel}
              </h3>
              <p className="font-mono text-[10px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">
                File: {activeTemplate.filename}
              </p>
            </div>

            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="font-mono text-[10px] uppercase text-[#9A3A22] dark:text-[#E58A6F] hover:underline flex items-center gap-1"
                title="Reset all placeholders to active case defaults"
              >
                <RotateCcw size={11} /> Reset
              </button>
              <button
                type="button"
                onClick={handleSyncToCase}
                className="font-mono text-[10px] uppercase text-[#18795B] dark:text-[#4CC39A] hover:underline"
                title="Save edited SOP reason / location back to case record"
              >
                Save to Case
              </button>
            </div>
          </div>

          {/* Text & Textarea Variable Inputs */}
          <div className="space-y-3">
            {textAndAreaFields.map((f) => (
              <div key={f.key}>
                <label
                  htmlFor={`tpl-var-${f.key}`}
                  className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#5A5048] dark:text-[#9E9289] mb-1"
                >
                  {f.label}
                </label>
                {f.type === 'textarea' ? (
                  <textarea
                    id={`tpl-var-${f.key}`}
                    rows={3}
                    value={formValues[f.key] ?? ''}
                    onChange={(e) => handleFieldChange(f.key, e.target.value)}
                    placeholder={f.placeholder || f.label}
                    className="field py-2 h-auto text-[12px] font-sans leading-relaxed bg-white dark:bg-[#140D0B]"
                  />
                ) : (
                  <input
                    id={`tpl-var-${f.key}`}
                    type="text"
                    value={formValues[f.key] ?? ''}
                    onChange={(e) => handleFieldChange(f.key, e.target.value)}
                    placeholder={f.placeholder || f.label}
                    className="field h-9 text-[12px] font-sans bg-white dark:bg-[#140D0B]"
                  />
                )}
              </div>
            ))}
          </div>

          {/* Conditional Clauses & Checkboxes */}
          {checkboxFields.length > 0 && (
            <div className="pt-3 border-t border-[#EFEAE1] dark:border-[#261B18] space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] font-bold text-[#B5893D] dark:text-[#C89D4F]">
                Conditional Clauses &amp; Checkboxes ({checkboxFields.length})
              </div>
              <div className="space-y-1.5">
                {checkboxFields.map((f) => (
                  <label
                    key={f.key}
                    className="flex items-start gap-2.5 p-2 border border-[#E6DFD1] dark:border-[#2A1F1C] bg-[#F7F5F0]/60 dark:bg-[#140D0B] cursor-pointer text-[11.5px]"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(formValues[f.key])}
                      onChange={(e) => handleFieldChange(f.key, e.target.checked)}
                      className="mt-0.5 accent-[#B5893D]"
                    />
                    <span className="leading-snug text-[#181210] dark:text-[#F4EFE6]">
                      {f.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* ==================== RIGHT COLUMN: LIVE FORMATTED A4 PREVIEW ==================== */}
        <div className="xl:col-span-8 subpanel p-6 sm:p-10 overflow-x-auto flex flex-col items-center gap-8 bg-[#EAE4D7]/70 dark:bg-[#0E0908]">
          <div
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'top center',
              transition: 'transform 200ms cubic-bezier(0.2, 0, 0, 1)',
            }}
            className="flex flex-col items-center gap-8 w-full max-w-[820px]"
          >
            {pages.map((page, idx) => {
              const pageNum = idx + 1;
              if (pageView !== 'ALL' && pageView !== pageNum) return null;

              return (
                <article
                  key={page.pageTitle || pageNum}
                  id={`docx-page-${pageNum}`}
                  aria-label={`Document Page ${pageNum}`}
                  className="relative w-full max-w-[820px] min-h-[1060px] bg-[#FDFBF7] text-[#181210] dark:bg-[#191210] dark:text-[#F4EFE6] border border-[#D8CEBE] dark:border-[#332521] shadow-2xl p-10 sm:p-14 flex flex-col justify-between"
                >
                  <CornerBrackets />

                  <div>
                    {/* Top Template Letterhead or Plain Client Draft Header */}
                    {activeTemplate.hasLetterhead ? (
                      <header className="pb-5 mb-6 border-b-2 border-[#1D4ED8]/80 dark:border-[#C89D4F] flex flex-col items-center text-center gap-2">
                        <div className="bg-white px-5 py-2.5 border border-[#E6DFD1] shadow-sm">
                          <img
                            src="/vca-header.png"
                            alt="VC & Associates — Advocates | Consultants"
                            className="h-12 sm:h-14 w-auto object-contain mx-auto"
                          />
                        </div>
                        <div className="w-full flex items-center justify-between font-mono text-[10px] text-[#6E655F] dark:text-[#9E9289] pt-1">
                          <span>{activeTemplate.docCode} · {selectedCase.caseNo}</span>
                          <span className="text-[#18795B] dark:text-[#4CC39A] font-bold">
                            PAGE {String(pageNum).padStart(2, '0')} OF {String(totalPages).padStart(2, '0')}
                          </span>
                        </div>
                      </header>
                    ) : (
                      <header className="pb-3 mb-5 border-b border-dashed border-[#DED6C6] dark:border-[#2C201C] flex items-center justify-between font-mono text-[10px] text-[#6E655F] dark:text-[#9E9289]">
                        <span>
                          CLIENT REGISTERED EMAIL DRAFT (SOP STEP 8) · {selectedCase.client.email}
                        </span>
                        <span className="text-[#18795B] dark:text-[#4CC39A] font-bold">
                          PAGE {String(pageNum).padStart(2, '0')} OF {String(totalPages).padStart(2, '0')}
                        </span>
                      </header>
                    )}

                    {/* Document Blocks */}
                    <div className="space-y-3.5 text-[13px] leading-[1.72]">
                      {page.blocks.map((block, bIdx) => {
                        if (block.type === 'metaLine') {
                          return (
                            <div key={bIdx} className="font-semibold whitespace-pre-line">
                              {block.text}
                            </div>
                          );
                        }

                        if (block.type === 'addressee') {
                          return (
                            <div key={bIdx} className="py-1 space-y-0.5">
                              {(block.lines || []).map((ln, lIdx) => (
                                <div
                                  key={lIdx}
                                  className={cx(
                                    (lIdx === 0 || lIdx === 2) && 'font-bold',
                                  )}
                                >
                                  {ln}
                                </div>
                              ))}
                            </div>
                          );
                        }

                        if (block.type === 'subject') {
                          return (
                            <div
                              key={bIdx}
                              className="p-3 border-l-[3px] border-l-[#B5893D] bg-[#FBF5E8] dark:bg-[#1F1610] dark:border-l-[#C89D4F] font-bold underline underline-offset-4"
                            >
                              {block.text}
                            </div>
                          );
                        }

                        if (block.type === 'referenceBlock') {
                          return (
                            <div key={bIdx} className="my-2">
                              {block.title && (
                                <div className="font-bold text-[12px] mb-1">{block.title}</div>
                              )}
                              <table className="w-full border-collapse border border-[#D8CEBE] dark:border-[#332521] text-[12px]">
                                <tbody>
                                  {(block.items || []).map((it) => (
                                    <tr
                                      key={it.label}
                                      className="border-b border-[#E6DFD1] dark:border-[#2A1F1C]"
                                    >
                                      <td className="py-1.5 px-3 font-mono text-[11px] font-bold text-[#5A5048] dark:text-[#9E9289] w-5/12 border-r border-[#E6DFD1] dark:border-[#2A1F1C] bg-[#F7F4EC]/70 dark:bg-[#140D0B]">
                                        {it.label}
                                      </td>
                                      <td className="py-1.5 px-3 font-semibold">{it.value}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          );
                        }

                        if (block.type === 'salutation') {
                          return (
                            <div key={bIdx} className="font-bold pt-1">
                              {block.text}
                            </div>
                          );
                        }

                        if (block.type === 'sectionHeading') {
                          return (
                            <h4
                              key={bIdx}
                              className="font-bold text-[13.5px] uppercase tracking-[0.04em] pt-2 text-[#181210] dark:text-[#C89D4F]"
                            >
                              {block.text}
                            </h4>
                          );
                        }

                        if (block.type === 'paragraph') {
                          return (
                            <p key={bIdx} className="text-justify whitespace-pre-line">
                              {block.text}
                            </p>
                          );
                        }

                        if (block.type === 'highlightBox') {
                          return (
                            <div
                              key={bIdx}
                              className="p-3.5 border border-[#DED6C6] bg-[#F7F4EC] dark:border-[#2C201C] dark:bg-[#140D0B] space-y-1"
                            >
                              <div className="font-bold text-[#7A5A22] dark:text-[#C89D4F]">
                                {block.title}
                              </div>
                              {(block.lines || []).map((ln, lIdx) => (
                                <div key={lIdx} className="font-medium">
                                  {ln}
                                </div>
                              ))}
                            </div>
                          );
                        }

                        if (block.type === 'bulletList') {
                          return (
                            <ul key={bIdx} className="list-disc pl-6 space-y-1.5 text-justify">
                              {(block.items || []).map((it, iIdx) => (
                                <li key={iIdx}>{it}</li>
                              ))}
                            </ul>
                          );
                        }

                        if (block.type === 'numberedList') {
                          return (
                            <ol key={bIdx} className="list-decimal pl-6 space-y-2 text-justify">
                              {(block.items || []).map((it, iIdx) => (
                                <li key={iIdx} className="pl-1">
                                  {it}
                                </li>
                              ))}
                            </ol>
                          );
                        }

                        if (block.type === 'checkboxGrid') {
                          return (
                            <div
                              key={bIdx}
                              className="p-3.5 border border-[#DED6C6] bg-[#F7F4EC]/60 dark:border-[#2C201C] dark:bg-[#140D0B] space-y-2"
                            >
                              {block.title && (
                                <div className="font-bold text-[12px]">{block.title}</div>
                              )}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[12px]">
                                {(block.items || []).map((it, iIdx) => (
                                  <div
                                    key={iIdx}
                                    className={cx(
                                      'flex items-center gap-2',
                                      it.checked
                                        ? 'font-bold text-[#18795B] dark:text-[#4CC39A]'
                                        : 'text-[#6E655F] dark:text-[#8A7E74]',
                                    )}
                                  >
                                    <span>{it.checked ? '☑' : '☐'}</span>
                                    <span>{it.label}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        }

                        if (block.type === 'signOff') {
                          return (
                            <div
                              key={bIdx}
                              className="pt-5 mt-4 border-t border-[#E6DFD1] dark:border-[#2A1F1C] space-y-0.5"
                            >
                              {(block.lines || []).map((ln, lIdx) => (
                                <div
                                  key={lIdx}
                                  className={cx(lIdx <= 2 && 'font-bold')}
                                >
                                  {ln}
                                </div>
                              ))}
                            </div>
                          );
                        }

                        return null;
                      })}
                    </div>
                  </div>

                  {/* Page Footer: Official VC & Associates Footer or Plain Client Draft Footer */}
                  {activeTemplate.footerType !== 'NONE' ? (
                    <footer className="mt-10 pt-3 border-t-2 border-[#181210] dark:border-[#C89D4F] text-center font-mono text-[10px] leading-relaxed text-[#5A5048] dark:text-[#9E9289]">
                      <div className="font-bold text-[#181210] dark:text-[#F4EFE6]">
                        {VCA_FOOTER_CONTACT_LINE}
                      </div>
                      <div>Address: {VCA_DEFAULT_OFFICE_GURUGRAM}</div>
                      {activeTemplate.footerType === 'TWO_CITIES' && (
                        <div>{VCA_DEFAULT_OFFICE_BANGALORE}</div>
                      )}
                    </footer>
                  ) : (
                    <footer className="mt-10 pt-3 border-t border-[#DED6C6] dark:border-[#2C201C] flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em] text-[#7A7067] dark:text-[#8A7E74]">
                      <span>RESOLVE 360 SOP STEP 8 · CLIENT EMAIL DISPATCH DRAFT</span>
                      <span>BORROWER: {formValues.clientName || selectedCase.client.name}</span>
                    </footer>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
