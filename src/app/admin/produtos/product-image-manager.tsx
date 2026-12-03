"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { uploadProductImage } from "@/lib/actions/upload";
import { deleteProductImage, reorderProductImage } from "@/lib/actions/products";

interface ProductImage {
  id: string;
  url: string;
  alt: string | null;
  position: number;
}

export function ProductImageManager({
  productId,
  images,
}: {
  productId: string;
  images: ProductImage[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleUpload(formData: FormData) {
    setError(null);
    const result = await uploadProductImage(productId, formData);
    if (result?.error) setError(result.error);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="mb-3 text-sm text-muted">Imagens do produto</p>

      {images.length === 0 ? (
        <p className="text-sm text-muted">Nenhuma imagem cadastrada ainda.</p>
      ) : (
        <div className="grid grid-cols-4 gap-3">
          {images.map((img, idx) => (
            <div key={img.id} className="relative aspect-square overflow-hidden rounded-lg border border-border">
              <Image src={img.url} alt={img.alt ?? ""} fill className="object-cover" />
              {idx === 0 && (
                <span className="absolute left-1 top-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-base">
                  Principal
                </span>
              )}
              <div className="absolute bottom-1 right-1 flex gap-1">
                {idx > 0 && (
                  <button
                    disabled={pending}
                    onClick={() => startTransition(() => reorderProductImage(img.id, productId, idx - 1))}
                    className="rounded bg-base/80 px-1.5 py-0.5 text-[10px] text-text"
                  >
                    ↑
                  </button>
                )}
                <button
                  disabled={pending}
                  onClick={() => startTransition(() => deleteProductImage(img.id, productId))}
                  className="rounded bg-base/80 px-1.5 py-0.5 text-[10px] text-danger"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <form action={handleUpload} className="mt-4 flex items-center gap-2">
        <input ref={fileRef} type="file" name="file" accept="image/*" className="text-sm text-muted" />
        <button className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-base">Enviar</button>
      </form>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
