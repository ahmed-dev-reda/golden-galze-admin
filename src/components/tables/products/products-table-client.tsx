"use client";

import Image from "next/image";
import { useState } from "react";
import { MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ProductTableActions from "./product-table-actions";
import AddDonutDialog from "@/components/forms/add-donut-dialog";
import { deleteDonut } from "@/app/dashboard/products/actions";
import type { Donut } from "./products-table";

export default function ProductsTableClient({
  initialDonuts,
}: {
  initialDonuts: Donut[];
}) {
  const [donuts, setDonuts] = useState(initialDonuts);

  function addProduct(product: Donut) {
    setDonuts((current) => [
      product,
      ...current.filter((donut) => donut.id !== product.id),
    ]);
  }

  async function deleteProduct(productId: string) {
    const index = donuts.findIndex((donut) => donut.id === productId);
    const product = donuts[index];
    if (!product) return { error: "المنتج المطلوب غير موجود." };

    setDonuts((current) => current.filter((donut) => donut.id !== productId));

    try {
      const result = await deleteDonut(productId);
      if (result.error) {
        setDonuts((current) => {
          if (current.some((donut) => donut.id === productId)) return current;
          const restored = [...current];
          restored.splice(Math.min(index, restored.length), 0, product);
          return restored;
        });
      }
      return result;
    } catch (error) {
      setDonuts((current) => {
        if (current.some((donut) => donut.id === productId)) return current;
        const restored = [...current];
        restored.splice(Math.min(index, restored.length), 0, product);
        return restored;
      });
      throw error;
    }
  }

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("ar-EG", {
      style: "currency",
      currency: "EGP",
      maximumFractionDigits: 2,
    }).format(price);

  return (
    <>
      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-right">المنتج</TableHead>
              <TableHead className="text-right">السعر</TableHead>
              <TableHead className="text-right">الحالة</TableHead>
              <TableHead className="text-right">تاريخ الإضافة</TableHead>
              <TableHead className="text-left">الإجراءات</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {donuts.length > 0 ? (
              donuts.map((donut) => (
                <TableRow key={donut.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {donut.image_url ? (
                        <Image
                          src={donut.image_url}
                          alt={donut.name}
                          width={48}
                          height={48}
                          className="size-12 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="size-12 rounded-lg bg-muted" />
                      )}

                      <div className="space-y-1">
                        <p className="font-medium">{donut.name}</p>
                        <p className="max-w-[200px] truncate text-xs text-muted-foreground">
                          {donut.description || "بدون وصف"}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="font-medium">
                    {formatPrice(donut.price)}
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant={donut.is_available ? "default" : "secondary"}
                    >
                      {donut.is_available ? "متاح" : "غير متاح"}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    {new Date(donut.created_at).toLocaleDateString("ar-EG")}
                  </TableCell>

                  <TableCell className="text-left">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <ProductTableActions
                        productId={donut.id}
                        onDeleteProduct={deleteProduct}
                      />
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-32 text-center text-muted-foreground"
                >
                  لا توجد منتجات حتى الآن
                </TableCell>
              </TableRow>
            )}
          </TableBody>

          <TableFooter>
            <TableRow>
              <TableCell colSpan={5}>إجمالي المنتجات: {donuts.length}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
      <AddDonutDialog onCreated={addProduct} />
    </>
  );
}
