import React, { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc =
  `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const PDF_URL = "/Maersk.pdf";

//



const SEARCH_PHRASE = 'Gain on sale of non-current assets, etc';

export default function PdfHighlighter() {
  const docContainerRef = useRef(null);
  const [numPages, setNumPages] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [highlighted, setHighlighted] = useState(false);
  const [pageRerenderKey, setPageRerenderKey] = useState(0);

  function onDocLoadSuccess({ numPages }) {
    setNumPages(numPages);
    setLoaded(true);
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function clearHighlights() {
    const marks = docContainerRef.current?.querySelectorAll('mark.react-pdf-highlight') || [];
    marks.forEach((m) => {
      const parent = m.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(m.textContent || ''), m);
    });

    setPageRerenderKey((k) => k + 1);
    setHighlighted(false);
  }

  function highlightSearchPhrase() {
    clearHighlights();

    if (!docContainerRef.current) return;
    const pages = Array.from(docContainerRef.current.querySelectorAll('.react-pdf__Page'));

    const needle = SEARCH_PHRASE.toLowerCase();
    let foundAny = false;

    pages.forEach((pageEl) => {
      const spans = Array.from(pageEl.querySelectorAll('.textLayer span'));
      if (!spans.length) return;


      const spanTexts = spans.map((s) => s.textContent || '');
      const concat = spanTexts.join('');
      const concatLower = concat.toLowerCase();

      let startIndex = 0;
      while (true) {
        const idx = concatLower.indexOf(needle, startIndex);
        if (idx === -1) break;

        let charCount = 0;
        let startSpanIdx = -1;
        let startOffset = 0;
        let endSpanIdx = -1;
        let endOffset = 0;

        for (let i = 0; i < spanTexts.length; i++) {
          const len = spanTexts[i].length;
          if (startSpanIdx === -1 && charCount + len > idx) {
            startSpanIdx = i;
            startOffset = idx - charCount;
          }
          if (startSpanIdx !== -1 && charCount + len >= idx + needle.length) {
            endSpanIdx = i;
            endOffset = idx + needle.length - charCount;
            break;
          }
          charCount += len;
        }

        if (startSpanIdx !== -1 && endSpanIdx !== -1) {
          if (startSpanIdx === endSpanIdx) {
            const span = spans[startSpanIdx];
            const orig = span.textContent || '';
            const before = escapeHtml(orig.slice(0, startOffset));
            const mid = escapeHtml(orig.slice(startOffset, endOffset));
            const after = escapeHtml(orig.slice(endOffset));
            span.innerHTML = `${before}<mark class="react-pdf-highlight">${mid}</mark>${after}`;
          } else {
            const sSpan = spans[startSpanIdx];
            const sOrig = sSpan.textContent || '';
            const sBefore = escapeHtml(sOrig.slice(0, startOffset));
            const sMid = escapeHtml(sOrig.slice(startOffset));
            sSpan.innerHTML = `${sBefore}<mark class="react-pdf-highlight">${sMid}</mark>`;

            for (let si = startSpanIdx + 1; si < endSpanIdx; si++) {
              const midSpan = spans[si];
              const txt = escapeHtml(midSpan.textContent || '');
              midSpan.innerHTML = `<mark class="react-pdf-highlight">${txt}</mark>`;
            }

            const eSpan = spans[endSpanIdx];
            const eOrig = eSpan.textContent || '';
            const eMid = escapeHtml(eOrig.slice(0, endOffset));
            const eAfter = escapeHtml(eOrig.slice(endOffset));
            eSpan.innerHTML = `<mark class="react-pdf-highlight">${eMid}</mark>${eAfter}`;
          }
          foundAny = true;
        }

        startIndex = idx + needle.length;
      }
    });

    setHighlighted(foundAny);
    if (!foundAny) {
      console.warn('No matches found for:', SEARCH_PHRASE);
    }
  }

  useEffect(() => {
  }, []);

  return (
    <div className="pdf-shell">
      <div className="pdf-left" ref={docContainerRef}>
        <div className="header">
          <h2>Maersk Q2 2025 — PDF Viewer</h2>
          <div className="controls">
            <button onClick={highlightSearchPhrase} className="btn primary">Highlight via [3]</button>
            <button onClick={clearHighlights} className="btn">Clear highlights</button>
            <span className="status">{highlighted ? 'Highlighted' : 'Not highlighted'}</span>
          </div>
        </div>

        <div className="document-area" key={pageRerenderKey}>
          <Document
            file={PDF_URL}
            onLoadSuccess={onDocLoadSuccess}
            loading={<div className="loader">Loading PDF…</div>}
            renderMode="canvas"
            options={{}}
          >
            {Array.from(new Array(numPages), (el, index) => (
              <div className="page-wrap" key={`page_${index + 1}`}>
                <Page
                  pageNumber={index + 1}
                  width={860}
                  renderTextLayer={true}
                  renderAnnotationLayer={false}
                />
              </div>
            ))}
          </Document>
        </div>
      </div>

      <div className="pdf-right">
        <h3>Right-side Analysis / Controls</h3>
        <p className="analysis">
          No extraordinary or one-off items affecting EBITDA were reported in Maersk’s Q2 2025 results.
          The report explicitly notes EBITDA improvements stemmed from operational performance—
          including volume growth, cost control, and margin improvement across Ocean, Logistics & Services, and Terminals segments.
        </p>

        <div className="buttons-row">
          <button onClick={() => alert('[1] clicked')} className="btn">[1]</button>
          <button onClick={() => alert('[2] clicked')} className="btn">[2]</button>
          <button onClick={highlightSearchPhrase} className="btn primary">[3]</button>
        </div>

        <div className="note">
          Click <strong>[3]</strong> to highlight <em>"{SEARCH_PHRASE}"</em> inside the PDF on the left.
        </div>
      </div>

      <style jsx="true">{`
        .pdf-shell { display:flex; gap:16px; padding:18px; font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial; }
        .pdf-left { flex: 3; background:#fff; padding:12px; border-radius:8px; box-shadow:0 6px 18px rgba(0,0,0,0.06); overflow:auto; }
        .pdf-right { flex: 2; background:#fff; padding:16px; border-radius:8px; box-shadow:0 6px 18px rgba(0,0,0,0.06); }
        .header { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:12px; }
        .controls { display:flex; gap:8px; align-items:center; }
        .btn { padding:8px 12px; border-radius:6px; border:1px solid #e5e7eb; background:#fff; cursor:pointer; }
        .btn.primary { background:#0ea5a4; color:white; border-color:#0ea5a4; }
        .status { font-size:13px; color:#374151; margin-left:8px; }
        .page-wrap { margin-bottom:18px; position:relative; display:inline-block; box-shadow: 0 4px 12px rgba(0,0,0,0.04); }
        .analysis { color:#374151; line-height:1.45; }
        .buttons-row { margin-top:12px; display:flex; gap:8px; }
        .note { margin-top:12px; color:#6b7280; font-size:14px; }
        /* mark style for highlight */
        mark.react-pdf-highlight { background: #ffeb3b; color:inherit; padding:0; border-radius:2px; }
      `}</style>
    </div>
  );
}
