"use client";

import Image from "next/image";
import { useEffect } from "react";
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
import { DeleteCategoryButton } from "./delete-category-button";
import { TodayStockEditor } from "./today-stock-editor";
import { BulkTodayStockForm } from "./bulk-today-stock-form";
import AddProductDialog from "@/components/forms/add-product-dialog";
import EditProductForm from "@/components/forms/edit-product-form";
import { deleteDonut } from "@/app/dashboard/products/actions";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import {
  addProduct,
  removeProduct,
  restoreProduct,
  setEditingId,
  setProducts,
  updateProduct,
} from "@/lib/store/products-slice";
import type { Donut } from "./products-table";

export default function ProductsTableClient({
  initialDonuts,
  businessDate,
}: {
  initialDonuts: Donut[];
  businessDate: string;
}) {
  const dispatch = useAppDispatch();
  const { items, initialized, editingId } = useAppSelector(
    (state) => state.products,
  );
  const donuts = initialized ? items : initialDonuts;
  const editingDonut = editingId
    ? donuts.find((donut) => donut.id === editingId) ?? null
    : null;
  const categories = Array.from(
    new Set(
      donuts
        .map((donut) => donut.category?.trim())
        .filter((category): category is string => Boolean(category)),
    ),
  );

  // Keep the Redux table in sync with the products loaded on the server.
  useEffect(() => {
    dispatch(setProducts(initialDonuts));
  }, [dispatch, initialDonuts]);

  async function deleteProduct(productId: string) {
    const index = donuts.findIndex((donut) => donut.id === productId);
    const product = donuts[index];
    if (!product) return { error: "المنتج المطلوب غير موجود." };

    dispatch(removeProduct(productId));

    try {
      const result = await deleteDonut(productId);
      if (result.error) {
        dispatch(restoreProduct({ product, index }));
      }
      return result;
    } catch (error) {
      dispatch(restoreProduct({ product, index }));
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
      <BulkTodayStockForm
        productCount={donuts.length}
        businessDate={businessDate}
      />
      <div className="rounded-xl border overflow-x-auto">
        <Table className="min-w-md">
          <TableHeader>
            <TableRow>
              <TableHead className="text-right " colSpan={3}>
                المنتج
              </TableHead>
              <TableHead className="text-right">السعر</TableHead>
              <TableHead className="text-right">الحالة</TableHead>
              <TableHead className="text-right">الصنف</TableHead>
              <TableHead className="text-right">مخزون اليوم</TableHead>
              <TableHead className="text-left">الإجراءات</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {donuts.length > 0 ? (
              donuts.map((donut) => (
                <TableRow key={donut.id}>
                  <TableCell colSpan={3}>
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
                        {donut.description?.trim() && (
                          <p className="line-clamp-2 max-w-[240px] text-xs leading-5 text-muted-foreground">
                            {donut.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="font-medium">
                    {donut.discount_price === null ||
                    donut.discount_price === undefined ? (
                      formatPrice(donut.price)
                    ) : (
                      <span className="flex flex-col">
                        <span className="text-xs text-muted-foreground line-through">
                          {formatPrice(donut.price)}
                        </span>
                        <span>{formatPrice(Number(donut.discount_price))}</span>
                      </span>
                    )}
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant={donut.is_available ? "default" : "secondary"}
                    >
                      {donut.is_available ? "متاح" : "غير متاح"}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1">
                      {donut.category?.trim() ? (
                        <>
                          <span>{donut.category}</span>
                          <DeleteCategoryButton category={donut.category} />
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          بدون صنف
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    <TodayStockEditor
                      productId={donut.id}
                      initialStock={donut.today_stock}
                      soldToday={donut.soldToday ?? 0}
                      businessDate={businessDate}
                    />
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
                        onEditProduct={() => dispatch(setEditingId(donut.id))}
                      />
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-32 text-center text-muted-foreground"
                >
                  لا توجد منتجات حتى الآن
                </TableCell>
              </TableRow>
            )}
          </TableBody>

          <TableFooter>
            <TableRow>
              <TableCell colSpan={7}>
                إجمالي المنتجات: {donuts.length}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
      <AddProductDialog
        categories={categories}
        onCreated={(product) => dispatch(addProduct(product))}
      />
      {editingDonut && (
        <EditProductForm
          key={editingDonut.id}
          donut={editingDonut}
          categories={categories}
          mode="modal"
          onClose={() => dispatch(setEditingId(null))}
          onUpdated={(product) => dispatch(updateProduct(product))}
        />
      )}
    </>
  );
}
