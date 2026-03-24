import { useEffect, useMemo, useState } from "react";
import { AlertCircle, TrendingUp, TrendingDown, Edit2 } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface InventoryItem {
  id: string;
  productName: string;
  sku: string;
  stock: number;
  reorderLevel: number;
  lastUpdate: string;
}

interface StockHistory {
  id: string;
  productName: string;
  type: "ขาย" | "รับสินค้า" | "ปรับสต๊อก";
  quantity: number;
  date: string;
}

export function InventoryManagement() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [history, setHistory] = useState<StockHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [adjustmentMode, setAdjustmentMode] = useState<string | null>(null);
  const [adjustValue, setAdjustValue] = useState<number>(0);

  const formatThaiDate = (value?: string | null) => {
    if (!value) return "-";
    return new Date(value).toLocaleString("th-TH");
  };

  const loadInventory = async () => {
    const { data, error } = await supabase
      .from("products")
      .select("id, name, sku, stock, reorder_level, updated_at")
      .order("name", { ascending: true });

    if (error) {
      console.log(error);
      return;
    }

    const mapped: InventoryItem[] = (data ?? []).map((item: any) => ({
      id: item.id,
      productName: item.name,
      sku: item.sku,
      stock: item.stock ?? 0,
      reorderLevel: item.reorder_level ?? 0,
      lastUpdate: formatThaiDate(item.updated_at),
    }));

    setInventory(mapped);
  };

  const loadHistory = async () => {
    const { data, error } = await supabase
      .from("stock_movements")
      .select(`
        id,
        type,
        quantity,
        created_at,
        products(name)
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.log(error);
      return;
    }

    const mapped: StockHistory[] = (data ?? []).map((record: any) => ({
      id: record.id,
      productName: record.products?.name ?? "-",
      type: record.type,
      quantity: record.quantity,
      date: formatThaiDate(record.created_at),
    }));

    setHistory(mapped);
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([loadInventory(), loadHistory()]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdjustStock = async (id: string) => {
    if (adjustValue === 0) return;

    const item = inventory.find((product) => product.id === id);
    if (!item) return;

    const newStock = Math.max(0, item.stock + adjustValue);
    const actualChange = newStock - item.stock;

    const { error: updateError } = await supabase
      .from("products")
      .update({
        stock: newStock,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      console.log(updateError);
      return;
    }

    const movementType =
      actualChange > 0 ? "รับสินค้า" : "ปรับสต๊อก";

    const { error: historyError } = await supabase
      .from("stock_movements")
      .insert({
        product_id: id,
        type: movementType,
        quantity: actualChange,
      });

    if (historyError) {
      console.log(historyError);
    }

    setAdjustmentMode(null);
    setAdjustValue(0);
    loadData();
  };

  const lowStockItems = useMemo(
    () => inventory.filter((item) => item.stock <= item.reorderLevel),
    [inventory]
  );

  if (loading) {
    return <div className="p-6">กำลังโหลดข้อมูล...</div>;
  }

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl mb-6">จัดการสต๊อกสินค้า</h1>

      {lowStockItems.length > 0 && (
        <div className="bg-red-50 border-2 border-red-400 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <AlertCircle className="w-7 h-7 text-red-600" />
            <h2 className="text-xl text-red-600">
              แจ้งเตือนสินค้าใกล้หมด ({lowStockItems.length} รายการ)
            </h2>
          </div>
          <div className="space-y-2">
            {lowStockItems.map((item) => (
              <div
                key={item.id}
                className="bg-white p-3 rounded-lg flex justify-between items-center"
              >
                <div>
                  <span className="font-medium">{item.productName}</span>
                  <span className="text-gray-600 ml-2">({item.sku})</span>
                </div>
                <div className="text-red-600">
                  คงเหลือ: {item.stock} / {item.reorderLevel}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-lg overflow-x-auto mb-6">
        <h2 className="text-xl p-4 bg-gray-100">สต๊อกคงเหลือ</h2>
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-4 text-left">SKU</th>
              <th className="px-4 py-4 text-left">ชื่อสินค้า</th>
              <th className="px-4 py-4 text-right">สต๊อก</th>
              <th className="px-4 py-4 text-right">จุดสั่งซื้อ</th>
              <th className="px-4 py-4 text-left">อัพเดทล่าสุด</th>
              <th className="px-4 py-4 text-center">สถานะ</th>
              <th className="px-4 py-4 text-center">ปรับสต๊อก</th>
            </tr>
          </thead>
          <tbody>
            {inventory.map((item) => {
              const isLowStock = item.stock <= item.reorderLevel;
              const isAdjusting = adjustmentMode === item.id;

              return (
                <tr key={item.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-4">{item.sku}</td>
                  <td className="px-4 py-4">{item.productName}</td>
                  <td className="px-4 py-4 text-right text-lg font-medium">
                    {item.stock}
                  </td>
                  <td className="px-4 py-4 text-right">{item.reorderLevel}</td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {item.lastUpdate}
                  </td>
                  <td className="px-4 py-4 text-center">
                    {isLowStock ? (
                      <span className="px-3 py-1 bg-red-100 text-red-600 rounded-full text-sm">
                        ใกล้หมด
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-green-100 text-green-600 rounded-full text-sm">
                        ปกติ
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    {isAdjusting ? (
                      <div className="flex gap-2 items-center justify-center">
                        <input
                          type="number"
                          value={adjustValue}
                          onChange={(e) => setAdjustValue(Number(e.target.value))}
                          className="w-20 px-3 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                          placeholder="±0"
                        />
                        <button
                          onClick={() => handleAdjustStock(item.id)}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                          บันทึก
                        </button>
                        <button
                          onClick={() => {
                            setAdjustmentMode(null);
                            setAdjustValue(0);
                          }}
                          className="px-4 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    ) : (
                      <div className="flex justify-center">
                        <button
                          onClick={() => {
                            setAdjustmentMode(item.id);
                            setAdjustValue(0);
                          }}
                          className="p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                          <Edit2 className="w-5 h-5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl shadow-lg overflow-x-auto">
        <h2 className="text-xl p-4 bg-gray-100">ประวัติการเคลื่อนไหวสินค้า</h2>
        <div className="divide-y">
          {history.map((record) => (
            <div
              key={record.id}
              className="p-4 flex items-center justify-between hover:bg-gray-50"
            >
              <div>
                <div className="font-medium">{record.productName}</div>
                <div className="text-sm text-gray-600">{record.type}</div>
              </div>
              <div className="text-right">
                <div className={record.quantity > 0 ? "text-green-600" : "text-red-600"}>
                  {record.quantity > 0 ? "+" : ""}
                  {record.quantity}
                </div>
                <div className="text-sm text-gray-600">{record.date}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}