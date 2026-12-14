import QRCode from "qrcode";

export function buildUpiPaymentUri(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  note?: string;
}): string {
  const pa = params.upiId.trim();
  const pn = (params.payeeName || "RISX-SMS").trim().slice(0, 50);
  const am = Number.isFinite(params.amount) ? params.amount.toFixed(2) : "0.00";
  const tn = (params.note || `Wallet deposit INR ${am}`).trim().slice(0, 50);

  return (
    `upi://pay?pa=${encodeURIComponent(pa)}` +
    `&pn=${encodeURIComponent(pn)}` +
    `&am=${encodeURIComponent(am)}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent(tn)}`
  );
}

export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 240,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0b0d14",
      light: "#ffffff",
    },
  });
}

export async function generateQrPngBuffer(payload: string): Promise<Buffer> {
  return QRCode.toBuffer(payload, {
    type: "png",
    width: 512,
    margin: 3,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0b0d14",
      light: "#ffffff",
    },
  });
}
