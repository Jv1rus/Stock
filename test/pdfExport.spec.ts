import { describe, it, expect, vi } from 'vitest';

// Mock jspdf to avoid browser APIs during unit tests
vi.mock('jspdf', () => {
  class MockDoc {
    internal: any;
    constructor() {
      this.internal = { pages: [1], pageSize: { getWidth: () => 595, getHeight: () => 842, width: 595, height: 842 } };
    }
    addPage() { this.internal.pages.push(1); }
    setFontSize() {}
    text() {}
    save() {}
    // autotable plugin attaches this in real usage; provide a noop implementation for tests
    autoTable() { return; }
    addImage() { return; }
  }
  return { jsPDF: MockDoc };
});

// mock autotable module (provide a default export used by pdfExport.ts)
vi.mock('jspdf-autotable', () => ({ default: () => {} }));

import { exportToPDF } from '../utils/pdfExport';

describe('exportToPDF smoke', () => {
  it('exports simple data without throwing', () => {
    expect(() => exportToPDF([{ a: 1, b: 'hello' }], 'test.pdf', 'Test')).not.toThrow();
  });

  it('exports sections without throwing', () => {
    const sections = [
      { title: 'S1', data: [{ 'Col A': 'value1', 'Col B': 'value2' }] },
      { title: 'S2', data: [{ 'Col A': 'x', 'Col B': 'y' }] },
    ];
    expect(() => exportToPDF(sections as any, 'multi.pdf', 'Multi', { orientation: 'landscape' })).not.toThrow();
  });
});
