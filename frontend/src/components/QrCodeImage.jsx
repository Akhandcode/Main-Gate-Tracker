import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrCodeImage({ value, size = 148 }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!value) {
      setDataUrl('');
      return;
    }

    QRCode.toDataURL(value, { width: size, margin: 1 })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [value, size]);

  if (!dataUrl) {
    return <div className="muted-text">Generating QR...</div>;
  }

  return <img src={dataUrl} alt={`QR code for ${value}`} width={size} height={size} />;
}
