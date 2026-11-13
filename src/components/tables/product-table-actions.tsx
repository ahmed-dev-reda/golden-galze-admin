"use client";
import { Pencil, Trash2 } from "lucide-react";
import { DropdownMenuContent, DropdownMenuItem } from "../ui/dropdown-menu";
import Link from "next/link";

export default function ProductTableActions({
  productId,
}: {
  productId: string;
}) {
  const onDelete = (productId: string) => {};
  return (
    <DropdownMenuContent align="end">
      <DropdownMenuItem>
        <Link
          href={`/dashboard/products/edit/${productId}`}
          className="flex items-center"
        >
          <Pencil className="ml-2 size-4" />
          تعديل
        </Link>
      </DropdownMenuItem>

      <DropdownMenuItem
        variant="destructive"
        onClick={() => onDelete(productId)}
      >
        <Trash2 className="ml-2 size-4" />
        حذف
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}
