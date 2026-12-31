import React, {useEffect, useState} from 'react';
import QRCode from 'qrcode';

interface QrCodeDisplayProps {
  value: string;
  size?: number;
  label?: string;
}

export function QrCodeDisplay({value, size = 180, label}: QrCodeDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#0A3B23',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch((err) => {
        console.error('QR generation failed:', err);
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div className="inline-flex flex-col items-center bg-white p-3 rounded-xl border border-emerald-200">
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={label || 'QR Code Pembayaran Parkir Arjawinangun'}
          width={size}
          height={size}
          className="block rounded-md"
          referrerPolicy="no-referrer"
        />
      ) : (
        <div
          style={{width: size, height: size}}
          className="bg-emerald-50 animate-pulse rounded-md"
        />
      )}
      {label && (
        <span className="mt-2 text-[11px] font-mono font-medium text-slate-600 tracking-tight">
          {label}
        </span>
      )}
    </div>
  );
}
