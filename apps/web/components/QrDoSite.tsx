import QRCode from 'qrcode';

/** Endereço completo do site público (RADAR_SITE_URL no servidor; na demonstração, o do navegador). */
export function urlDoSite(slug: string): string | null {
  const base = process.env.RADAR_SITE_URL?.replace(/\/+$/, '') ?? (typeof window !== 'undefined' ? `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}` : null);
  return base ? `${base}/${slug}` : null;
}

/**
 * QR code do site da lotérica para imprimir no balcão, na vitrine e nos bilhetes: o cliente aponta a câmera
 * e cai nos bolões à venda. Gerado aqui (SVG), sem serviço externo; baixa em SVG (imprime em qualquer tamanho).
 */
export async function QrDoSite({ slug, nome }: { slug: string; nome: string }) {
  const url = urlDoSite(slug);
  if (!url) {
    return <p className="text-sm text-zinc-500">Defina RADAR_SITE_URL (o endereço do sistema) para gerar o QR code do site.</p>;
  }
  const svg = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1c1c1a', light: '#ffffff' } });
  const arquivo = `qr-${slug}.svg`;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="w-40 shrink-0 rounded-md border border-zinc-200 bg-white p-2 dark:border-zinc-700" aria-label={`QR code para ${url}`} role="img" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="min-w-0 space-y-2 text-sm">
        <p>
          Aponte a câmera do celular: abre <span className="break-all font-mono text-xs">{url}</span>
        </p>
        <p className="text-zinc-500">Imprima e cole no balcão, na vitrine da loja e no verso dos recibos. O cliente vê os bolões de {nome} à venda e faz o pedido pelo WhatsApp.</p>
        <a className="botao" download={arquivo} href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}>
          Baixar QR code (SVG)
        </a>
      </div>
    </div>
  );
}
