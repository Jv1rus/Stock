import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

type PDFSection = { title?: string; data: any[] };
type PDFOptions = { orientation?: 'portrait' | 'landscape'; logoUrl?: string; logoWidth?: number; logoHeight?: number };
const fetchImageAsDataUrl = async (url: string): Promise<string | null> => {
    try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const blob = await res.blob();
        return await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (e) {
        return null;
    }
};

export const exportToPDF = async (
    dataOrSections: any[] | PDFSection[],
    filename: string,
    title?: string,
    options?: PDFOptions
) => {
    const rowsExist = Array.isArray(dataOrSections) && (dataOrSections as any[]).length > 0;
    if (!rowsExist) {
        alert('No data to export.');
        return;
    }

    const orientation = options?.orientation || 'portrait';
    const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation });
    // load logo if provided (or default path)
    const logoUrl = options?.logoUrl || '/assets/oga-DYXtje37.png';
    const logoData = await fetchImageAsDataUrl(logoUrl);
    const logoWidth = options?.logoWidth || 40;
    const logoHeight = options?.logoHeight || 40;
    const marginLeft = 40;
    const startY = 60;

    const isSections = Array.isArray(dataOrSections) && dataOrSections.length > 0 && (dataOrSections[0] as any).data !== undefined;

    const getHeaderAndBody = (rows: any[]) => {
        const header = Object.keys(rows[0] || {});
        const body = rows.map(row => header.map(h => (row[h] === undefined || row[h] === null) ? '' : String(row[h])));
        return { header, body };
    };

    const computeColumnStyles = (header: string[], body: string[][]) => {
        const { pageWidth } = getPageSize();
        // approximate character width in pts (depends on font, this is heuristic)
        const charPt = 5; // points per character approx
        const minCol = 40;
        const maxCol = Math.max(80, (pageWidth - marginLeft * 2) / Math.max(1, header.length) );

        // calculate approx widths
        const approxWidths = header.map((h, colIndex) => {
            let maxChars = h.length;
            for (let r = 0; r < body.length; r++) {
                const cell = body[r][colIndex];
                if (cell && cell.length > maxChars) maxChars = cell.length;
            }
            return Math.min(maxCol, Math.max(minCol, maxChars * charPt));
        });

        const total = approxWidths.reduce((s, v) => s + v, 0);
        const available = pageWidth - marginLeft * 2;
        const scale = total > available ? (available / total) : 1;

        const columnStyles: Record<number, any> = {};
        approxWidths.forEach((w, i) => {
            columnStyles[i] = { cellWidth: Math.max(30, Math.floor(w * scale)) };
        });
        return columnStyles;
    };

    // helper to get page dimensions (works across jsPDF versions)
    const getPageSize = () => {
        const pageSize: any = doc.internal.pageSize || doc.internal.pageSize || {};
        const pageWidth = pageSize.getWidth ? pageSize.getWidth() : pageSize.width;
        const pageHeight = pageSize.getHeight ? pageSize.getHeight() : pageSize.height;
        return { pageWidth, pageHeight };
    };

    if (!isSections) {
        const rows = dataOrSections as any[];
        const { header, body } = getHeaderAndBody(rows);
            const columnStyles = computeColumnStyles(header, body);
        // use the plugin's function form to ensure it works with ESM/CommonJS variants
        (autoTable as any)(doc, {
            head: [header],
            body,
            startY: title ? startY : 60,
            margin: { left: marginLeft, right: marginLeft, top: 60, bottom: 60 },
            styles: { fontSize: 10, cellPadding: 6 },
            headStyles: { fillColor: [59,130,246], textColor: [255,255,255] },
            columnStyles,
            tableWidth: 'auto',
            didDrawPage: (dataArg: any) => {
                // header
                if (title) {
                    // draw logo if available
                    if (logoData) {
                        try { (doc as any).addImage(logoData, 'PNG', marginLeft, 12, logoWidth, logoHeight); } catch(e) {}
                    }
                    doc.setFontSize(14);
                    const { pageWidth } = getPageSize();
                    const titleX = pageWidth / 2;
                    doc.text(title, titleX, 40, { align: 'center' });
                    doc.setFontSize(10);
                    doc.text(`Generated: ${new Date().toLocaleString()}`, marginLeft, 54);
                }

                // footer with page number
                const pageNumber = (doc.internal as any).pages ? (doc.internal as any).pages.length : dataArg.pageNumber;
                const { pageWidth, pageHeight } = getPageSize();
                doc.setFontSize(9);
                const footerText = `Page ${dataArg.pageNumber} of ${pageNumber}`;
                doc.text(footerText, pageWidth - marginLeft, pageHeight - 30, { align: 'right' });
            }
        });
    } else {
        const sections = dataOrSections as PDFSection[];
        sections.forEach((section, idx) => {
            if (idx > 0) doc.addPage();
            const secTitle = section.title || (title || '');
            const rows = section.data || [];
            if (rows.length === 0) return;
            const { header, body } = getHeaderAndBody(rows);
            // call plugin function directly for compatibility
            (autoTable as any)(doc, {
                head: [header],
                body,
                startY: secTitle ? startY : 60,
                margin: { left: marginLeft, right: marginLeft, top: 60, bottom: 60 },
                styles: { fontSize: 10, cellPadding: 6 },
                headStyles: { fillColor: [59,130,246], textColor: [255,255,255] },
                didDrawPage: (dataArg: any) => {
                    // header
                    if (secTitle) {
                        if (logoData) {
                            try { (doc as any).addImage(logoData, 'PNG', marginLeft, 12, logoWidth, logoHeight); } catch(e) {}
                        }
                        doc.setFontSize(14);
                        const { pageWidth } = getPageSize();
                        doc.text(secTitle, pageWidth / 2, 40, { align: 'center' });
                        doc.setFontSize(10);
                        doc.text(`Generated: ${new Date().toLocaleString()}`, marginLeft, 54);
                    }

                    // footer with page number
                    const pageNumber = (doc.internal as any).pages ? (doc.internal as any).pages.length : dataArg.pageNumber;
                    const { pageWidth, pageHeight } = getPageSize();
                    doc.setFontSize(9);
                    const footerText = `Page ${dataArg.pageNumber} of ${pageNumber}`;
                    doc.text(footerText, pageWidth - marginLeft, pageHeight - 30, { align: 'right' });
                }
            });
        });
    }

    // Ensure .pdf extension
    const outName = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
    doc.save(outName);
};

export default exportToPDF;
