import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAdminCustomers } from "@/lib/data/customers";
import ClientsTableActions from "./clients-table-actions";

import Link from "next/link";
import { connection } from "next/server";
import { getAdminOrders } from "@/lib/data/orders";

export type Customer = {
  id: string;
  name: string;
  phone: string;
  is_blocked: boolean;
  alternate_phone: string | null;
  created_at: string;
  address: string | null;
};
export default async function ClientsTable({
  blockedOnly = false,
  query = "",
}: {
  blockedOnly?: boolean;
  query?: string;
}) {
  await connection();
  const [customers, orders] = await Promise.all([
    getAdminCustomers(),
    getAdminOrders(),
  ]);
  const normalizedQuery = query.trim().toLowerCase();
  const phoneQuery = normalizedQuery.replace(/[\s-]/g, "");
  const displayedCustomers = customers
    .filter((customer) =>
      blockedOnly ? customer.is_blocked : !customer.is_blocked,
    )
    .filter((customer) => {
      if (!normalizedQuery) return true;

      const name = (customer.name ?? "").toLowerCase();
      if (name.includes(normalizedQuery)) return true;

      return [customer.phone, customer.alternate_phone].some((value) => {
        if (typeof value !== "string" || !value) return false;
        return value.replace(/[\s-]/g, "").toLowerCase().includes(phoneQuery);
      });
    });

  return (
    <div className="rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-right">العميل</TableHead>
            <TableHead className="text-right">الهاتف</TableHead>
            <TableHead className="text-right">الحالة</TableHead>
            <TableHead className="text-right">اجمال الطلبات</TableHead>
            <TableHead className="text-left">الإجراءات</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {displayedCustomers.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="py-8 text-center">
                {normalizedQuery
                  ? "مفيش عملاء مطابقين للبحث."
                  : blockedOnly
                    ? "لا يوجد عملاء محظورون."
                    : "لا يوجد عملاء لعرضهم."}
              </TableCell>
            </TableRow>
          ) : (
            displayedCustomers.map((customer) => {
              const userOrders = orders.filter(
                (order) => order.customer_id === customer.id,
              );
              return (
                <TableRow key={customer.id}>
                  <TableCell className="text-right">
                    <Link
                      href={`/dashboard/clients/${customer.id}`}
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {customer.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-right">{customer.phone}</TableCell>
                  <TableCell className="text-right">
                    {customer.is_blocked ? "محظور" : "نشط"}
                  </TableCell>
                  <TableCell className="text-right">
                    {userOrders.length}
                  </TableCell>
                  <TableCell className="text-left">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Link
                        href={`/dashboard/clients/${customer.id}`}
                        className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        عرض الملف
                      </Link>
                      <ClientsTableActions customer={customer} />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
