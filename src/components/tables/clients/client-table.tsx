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
}: {
  blockedOnly?: boolean;
}) {
  await connection();
  const [customers, orders] = await Promise.all([
    getAdminCustomers(),
    getAdminOrders(),
  ]);
  const displayedCustomers = blockedOnly
    ? customers.filter((customer) => customer.is_blocked)
    : customers.filter((customer) => !customer.is_blocked);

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
                {blockedOnly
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
                  <TableCell className="text-right">{customer.name}</TableCell>
                  <TableCell className="text-right">{customer.phone}</TableCell>
                  <TableCell className="text-right">
                    {customer.is_blocked ? "محظور" : "نشط"}
                  </TableCell>
                  <TableCell className="text-right">
                    {userOrders ? userOrders.length : 0}
                  </TableCell>
                  <TableCell className="text-left">
                    <ClientsTableActions customer={customer} />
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
