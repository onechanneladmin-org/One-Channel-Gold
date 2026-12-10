'use client';

import { useRef, useState } from 'react';
import { FileBadge, Printer, X } from 'lucide-react';
import type { Product } from '@/types';
import { purityLabel, KARAT_FACTORS } from '@/data/mockData';
import { GRAMS_PER_TROY_OZ } from '@/lib/weightUnit';

/**
 * Summary certificate shown for every listed item (meeting 2026-12-10).
 * Uses the certificate number uploaded in the admin portal when there is one; otherwise the
 * item carries OneGold's own internal certificate number, built from its SKU.
 */
export function certificateNumberFor(product: Product): string {
  if (product.certificateNumber) return product.certificateNumber;
  const ref = (product.sku || product.osku || product.id || '').toString().replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return `OG-MY-${ref || 'ITEM'}`;
}

export default function ItemCertificate({ product }: { product: Product }) {
  const [open, setOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const certNo = certificateNumberFor(product);
  const isInternal = !product.certificateNumber;
  const fineness = KARAT_FACTORS[product.karat];
  const rows: Array<[string, string]> = [
    ['Certificate No.', certNo],
    ['Item', product.name],
    ['SKU', product.sku || product.osku || '—'],
    ['Category', product.category ? product.category.charAt(0).toUpperCase() + product.category.slice(1) : '—'],
    ['Purity', product.karat ? `${purityLabel(product.karat)}${fineness ? ` · ${(fineness * 100).toFixed(1)}%` : ''}` : product.purity || '—'],
    ['Total weight', product.weight > 0 ? `${product.weight} g (${(product.weight / GRAMS_PER_TROY_OZ).toFixed(3)} oz)` : '—'],
    ['Metal colour', product.metalColor || '—'],
    ['Design / pattern', product.description ? product.description.slice(0, 140) : '—'],
    ['Hallmark', product.hallmark || '—'],
    ['Issued by', isInternal ? 'OneGold Malaysia Vault (internal certificate)' : 'Original certificate on file'],
  ];

  const print = () => {
    const el = sheetRef.current;
    if (!el) return;
    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) return;
    w.document.write(
      `<!DOCTYPE html><html><head><title>Certificate ${certNo}</title><style>
        body{font-family:Georgia,serif;margin:40px;color:#111}
        h1{font-size:22px;margin:0 0 4px} p.sub{color:#666;margin:0 0 24px;font-size:13px}
        table{width:100%;border-collapse:collapse;font-size:14px}
        td{border-bottom:1px solid #ddd;padding:8px 4px;vertical-align:top} td:first-child{width:35%;color:#555}
      </style></head><body>${el.innerHTML}</body></html>`
    );
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <>
      <div className="bg-[#0A0A0A] border border-[#C8A45D]/30 rounded-lg p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FileBadge className="w-5 h-5 text-[#C8A45D] shrink-0" />
          <div>
            <p className="text-[13px] uppercase tracking-wider text-[#AEB4C0]">Certificate</p>
            <p className="text-sm font-mono font-bold text-[#E3C27A]">{certNo}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-3 py-2 rounded-lg border border-[#C8A45D]/50 text-[#E3C27A] text-xs font-bold uppercase tracking-wider hover:bg-[#C8A45D]/10 cursor-pointer"
        >
          View certificate
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Item certificate">
          <div className="bg-white text-black rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-3 border-b">
              <span className="font-bold">Item certificate</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={print} className="inline-flex items-center gap-1 text-sm font-semibold px-3 py-1.5 rounded bg-black text-white cursor-pointer">
                  <Printer className="w-4 h-4" /> Print
                </button>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="p-1.5 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div ref={sheetRef} className="p-8" style={{ fontFamily: 'Georgia, serif' }}>
              <h1 className="text-2xl font-bold">OneGold Certificate of Authenticity</h1>
              <p className="sub text-sm text-gray-600 mb-6">Summary of the gold item · OneGold Malaysia Vault</p>
              <table className="w-full text-sm border-collapse">
                <tbody>
                  {rows.map(([k, v]) => (
                    <tr key={k} className="border-b border-gray-200">
                      <td className="py-2 pr-4 text-gray-600 align-top w-1/3">{k}</td>
                      <td className="py-2 font-medium">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
