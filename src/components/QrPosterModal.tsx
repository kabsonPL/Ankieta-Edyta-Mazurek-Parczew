import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import { SURVEY_INTRO } from '../data/surveyData';

interface QrPosterModalProps {
  open: boolean;
  onClose: () => void;
}

export function QrPosterModal({ open, onClose }: QrPosterModalProps) {
  const [surveyUrl, setSurveyUrl] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    setSurveyUrl(baseUrl);
  }, [open]);

  useEffect(() => {
    if (!open || !surveyUrl) return;
    let active = true;
    QRCode.toDataURL(surveyUrl, {
      width: 560,
      margin: 2,
      color: {
        dark: '#1D3557',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error('QR generation failed:', err);
      });
    return () => {
      active = false;
    };
  }, [open, surveyUrl]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(surveyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked in iframe
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'kod_qr_ankieta_parczew.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintPoster = () => {
    document.body.classList.add('printing-qr-poster');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-qr-poster');
    }, 300);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 overflow-y-auto print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-poster-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl bg-surface border border-hairline rounded-lg shadow-xl overflow-hidden print:border-0 print:shadow-none print:max-w-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-hairline">
          <h2 id="qr-poster-title" className="text-base font-semibold text-ink">
            Plakat A4 z kodem QR do druku
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-stone-soft transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          <div className="border border-hairline rounded-md p-6 sm:p-8 text-center bg-white">
            <p className="text-xs text-ink-muted mb-3">
              {SURVEY_INTRO.institution} · Badanie anonimowe
            </p>
            <h3
              className="font-serif text-2xl sm:text-[1.7rem] font-semibold text-ink leading-snug mb-2"
              style={{ textWrap: 'balance' }}
            >
              {SURVEY_INTRO.subtitle}
            </h3>
            <p className="text-sm text-ink-secondary mb-6 max-w-sm mx-auto leading-relaxed">
              Zeskanuj kod aparatem w telefonie, aby wypełnić krótką, całkowicie anonimową
              ankietę (17 pytań, ok. 5 minut).
            </p>

            <div className="inline-flex items-center justify-center p-3 border border-hairline rounded-md bg-white mb-5">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Kod QR prowadzący do anonimowej ankiety"
                  className="w-52 h-52 sm:w-56 sm:h-56"
                />
              ) : (
                <div className="w-52 h-52 sm:w-56 sm:h-56 bg-stone-soft animate-pulse rounded" />
              )}
            </div>

            <div className="pt-4 border-t border-hairline">
              <p className="text-xs text-ink-muted mb-1">Adres ankiety</p>
              <p className="font-mono text-xs text-navy break-all">{surveyUrl}</p>
              <p className="text-xs text-ink-muted mt-4">
                Autor badania: {SURVEY_INTRO.author}
              </p>
            </div>
          </div>

          <div className="no-print mt-5 flex flex-wrap items-center gap-2.5 justify-between">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-stone-soft text-ink rounded-md hover:bg-stone-muted transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-4 h-4 text-forest" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Skopiowano link' : 'Kopiuj link'}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-stone-soft text-ink rounded-md hover:bg-stone-muted transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Pobierz QR
              </button>
              <button
                type="button"
                onClick={handlePrintPoster}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-navy text-white rounded-md hover:bg-navy-hover transition-colors whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                Drukuj A4
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
