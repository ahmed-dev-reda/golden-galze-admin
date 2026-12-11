import { connection } from "next/server";
import { getAdminProductsWithTodaySales } from "@/lib/data/products";
import ProductsTableClient from "./products-table-client";

export type Donut = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  discount_price: number | null;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
  category: string;
  today_stock: number | null;
  soldToday?: number;
};

export default async function ProductsTable() {
  await connection();
  const { products, businessDate } = await getAdminProductsWithTodaySales();

  return (
    <ProductsTableClient
      initialDonuts={products as Donut[]}
      businessDate={businessDate}
    />
  );
}
