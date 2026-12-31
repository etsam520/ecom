import { ImageResponse } from "next/og";
import { MAX_INQUIRY_DEALERS, site } from "@/lib/site";

const SIZE = { width: 1200, height: 630 };

const KIND_LABELS: Record<string, string> = {
  site: "Dealer-quoted industrial supply",
  page: "Dealer-quoted industrial supply",
  product: "Product · Request dealer quotes",
  dealer: "Dealer · FirmExpo network",
  category: "Category · Industrial supply",
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const kind = (searchParams.get("kind") ?? "site").toLowerCase();
  const safeKind = kind in KIND_LABELS ? kind : "site";
  const title = (searchParams.get("title") ?? "").trim().slice(0, 120) || `${site.name}`;
  const defaultSubtitle =
    safeKind === "site"
      ? `Select products. Send one inquiry. Get quotes from up to ${MAX_INQUIRY_DEALERS} matching dealers.`
      : "Industrial sourcing, quoted by dealers — no online checkout.";
  const subtitle = (searchParams.get("subtitle") ?? "").trim().slice(0, 150) || defaultSubtitle;
  const kicker = KIND_LABELS[safeKind] ?? KIND_LABELS.site;
  const titleSize = title.length > 72 ? 50 : title.length > 46 ? 60 : 74;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
          background: "#f4f4f2",
          color: "#171717",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div
              style={{
                width: 58,
                height: 58,
                background: "#171717",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                fontWeight: 800,
                letterSpacing: -0.5,
                color: "#ffffff",
                marginRight: 18,
              }}
            >
              FE
            </div>
            <div style={{ display: "flex", fontSize: 30, fontWeight: 700, letterSpacing: -0.5 }}>
              {site.name}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              padding: "10px 20px",
              border: "1px solid #dadad7",
              background: "#ffffff",
              color: "#5c5c5c",
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: 1.5,
              textTransform: "uppercase",
            }}
          >
            {kicker}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            maxWidth: 1030,
            borderLeft: "4px solid #171717",
            paddingLeft: 34,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: titleSize,
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: -1.5,
              color: "#171717",
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 24,
              fontSize: 28,
              lineHeight: 1.4,
              color: "#5c5c5c",
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #dadad7",
            paddingTop: 28,
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ width: 56, height: 4, background: "#171717", marginRight: 18 }} />
            <div style={{ display: "flex", fontSize: 21, color: "#5c5c5c" }}>
              One inquiry · Up to {MAX_INQUIRY_DEALERS} dealer quotes · No online checkout
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 23, fontWeight: 700, color: "#171717" }}>
            {site.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
          </div>
        </div>
      </div>
    ),
    {
      ...SIZE,
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    },
  );
}
