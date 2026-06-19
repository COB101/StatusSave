import { forwardRef } from "react";
import { formatCurrency } from "@/lib/format";
import { getImageUrl } from "@/lib/imageUrl";

export interface StatusCardProduct {
  title: string;
  price: number;
  currency: string;
  imageUrl?: string | null;
  description?: string | null;
  category?: string | null;
}

export interface StatusCardStore {
  storeName?: string | null;
  whatsappNumber?: string | null;
  storeSlug?: string | null;
}

interface StatusCardProps {
  product: StatusCardProduct;
  store: StatusCardStore;
}

const StatusCard = forwardRef<HTMLDivElement, StatusCardProps>(
  ({ product, store }, ref) => {
    const imageUrl = getImageUrl(product.imageUrl);
    const storeName = store.storeName ?? "My Store";
    const whatsapp = store.whatsappNumber
      ? `wa.me/${store.whatsappNumber.replace(/\D/g, "")}`
      : null;

    return (
      <div
        ref={ref}
        style={{
          width: 540,
          height: 960,
          position: "relative",
          overflow: "hidden",
          fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif",
          backgroundColor: "#111",
          borderRadius: 0,
        }}
      >
        {/* Product image — full bleed */}
        {imageUrl ? (
          <img
            src={imageUrl}
            crossOrigin="anonymous"
            alt={product.title}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        ) : (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(135deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%)",
            }}
          />
        )}

        {/* Dark gradient overlay (stronger at bottom) */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to bottom, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.05) 38%, rgba(0,0,0,0.55) 65%, rgba(0,0,0,0.92) 100%)",
          }}
        />

        {/* Top bar — store name + category badge */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "28px 28px 0",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: "rgba(255,255,255,0.2)",
                backdropFilter: "blur(6px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: 16,
                color: "#fff",
                border: "1.5px solid rgba(255,255,255,0.35)",
                flexShrink: 0,
              }}
            >
              {storeName[0]?.toUpperCase() ?? "S"}
            </div>
            <span
              style={{
                color: "#fff",
                fontSize: 15,
                fontWeight: 600,
                letterSpacing: "0.01em",
                textShadow: "0 1px 4px rgba(0,0,0,0.5)",
              }}
            >
              {storeName}
            </span>
          </div>

          {product.category && (
            <span
              style={{
                background: "rgba(255,255,255,0.18)",
                backdropFilter: "blur(6px)",
                border: "1px solid rgba(255,255,255,0.3)",
                borderRadius: 999,
                color: "#fff",
                fontSize: 12,
                fontWeight: 600,
                padding: "5px 14px",
                letterSpacing: "0.03em",
              }}
            >
              {product.category}
            </span>
          )}
        </div>

        {/* Bottom content */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            padding: "0 28px 32px",
          }}
        >
          {/* Title */}
          <div
            style={{
              color: "#fff",
              fontSize: 34,
              fontWeight: 800,
              lineHeight: 1.18,
              letterSpacing: "-0.02em",
              marginBottom: 10,
              textShadow: "0 2px 12px rgba(0,0,0,0.4)",
            }}
          >
            {product.title}
          </div>

          {/* Description snippet */}
          {product.description && (
            <div
              style={{
                color: "rgba(255,255,255,0.75)",
                fontSize: 15,
                lineHeight: 1.5,
                marginBottom: 16,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {product.description}
            </div>
          )}

          {/* Price */}
          <div
            style={{
              color: "#4ade80",
              fontSize: 42,
              fontWeight: 900,
              letterSpacing: "-0.03em",
              marginBottom: 20,
              textShadow: "0 2px 16px rgba(74,222,128,0.3)",
            }}
          >
            {formatCurrency(product.price, product.currency)}
          </div>

          {/* CTA pill */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div
              style={{
                background: "#25D366",
                borderRadius: 14,
                color: "#fff",
                fontWeight: 700,
                fontSize: 17,
                padding: "14px 28px",
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexShrink: 0,
                boxShadow: "0 4px 20px rgba(37,211,102,0.4)",
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              Order on WhatsApp
            </div>

            {whatsapp && (
              <div
                style={{
                  color: "rgba(255,255,255,0.6)",
                  fontSize: 12,
                  fontWeight: 500,
                }}
              >
                {whatsapp}
              </div>
            )}
          </div>

          {/* StatusSave watermark */}
          <div
            style={{
              marginTop: 18,
              color: "rgba(255,255,255,0.35)",
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            via StatusSave
          </div>
        </div>
      </div>
    );
  }
);

StatusCard.displayName = "StatusCard";
export default StatusCard;
