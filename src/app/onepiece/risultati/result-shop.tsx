import { ShopLogo } from "@/components/shop-logo";

export type ResultShop = { name: string; logo_url: string | null };

// Logo e nome del locale nel riepilogo di un risultato.
export function ResultShopLine({ shop }: { shop: ResultShop }) {
  return (
    <p className="flex items-center gap-2 text-sm font-bold">
      <ShopLogo name={shop.name} logoUrl={shop.logo_url} size={40} />
      <span className="min-w-0 break-words">{shop.name}</span>
    </p>
  );
}
