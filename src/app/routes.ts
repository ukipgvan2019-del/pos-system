import { createBrowserRouter } from "react-router";
import { PosLayout } from "./components/pos-layout";
import { PosScreen } from "./components/pos-screen";
import { ProductManagement } from "./components/product-management";
import { InventoryManagement } from "./components/inventory-management";
import { Reports } from "./components/reports";
import { Bill } from "./components/bill-management";
import { BillPrint } from "./components/bill-print";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: PosLayout,
    children: [
      { index: true, Component: PosScreen },
      { path: "products", Component: ProductManagement },
      { path: "inventory", Component: InventoryManagement },
      { path: "reports", Component: Reports },
      { path: "bill", Component: Bill },
    ],
  },

  {
    path: "/bill-print/:id",
    Component: BillPrint,
  },
]);
