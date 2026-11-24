import { connection } from "next/server";
import { cairoBusinessDate } from "@/lib/business-date";
import { getAdminProducts } from "@/lib/data/products";
import ProductsTableClient from "./products-table-client";

export type Donut = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
  quantity: number;
  category: string;
  today_stock: number | null;
};

export default async function ProductsTable() {
  await connection();
  const donuts = (await getAdminProducts()) as Donut[];

  return (
    <ProductsTableClient
      initialDonuts={donuts}
      todayDate={cairoBusinessDate()}
    />
  );
}
