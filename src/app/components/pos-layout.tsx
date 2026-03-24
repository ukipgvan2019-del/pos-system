import { Outlet, Link, useLocation } from "react-router";
import { ShoppingCart, Package, Warehouse, BarChart3, BrickWallIcon, Blinds, Receipt, ReceiptCentIcon } from "lucide-react";

export function PosLayout() {
  const location = useLocation();
  
  const navItems = [
    { path: "/", label: "ขายหน้าร้าน", icon: ShoppingCart },
    { path: "/products", label: "สินค้า", icon: Package },
    { path: "/inventory", label: "สต๊อก", icon: Warehouse },
    { path: "/bill", label: "ใบเสร็จ", icon: Receipt   },
    { path: "/reports", label: "รายงาน", icon: BarChart3 },
  ];

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-blue-600 text-white px-4 py-3 shadow-lg">
        <h1 className="text-2xl">ระบบ POS</h1>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <nav className="bg-white shadow-lg w-24 md:w-32 flex flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center justify-center py-6 gap-2 border-b touch-manipulation active:scale-95 transition-transform ${
                  isActive
                    ? "bg-blue-50 text-blue-600 border-l-4 border-l-blue-600"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                <Icon className="w-7 h-7" />
                <span className="text-xs text-center px-1">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
