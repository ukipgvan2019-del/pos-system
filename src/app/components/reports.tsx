import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { TrendingUp, DollarSign, Package, Calendar } from "lucide-react";

interface SalesData {
  date: string;
  sales: number;
  profit: number;
}

interface TopProduct {
  name: string;
  quantity: number;
  revenue: number;
}

const mockSalesData: SalesData[] = [
  { date: "1 มี.ค.", sales: 12500, profit: 3750 },
  { date: "2 มี.ค.", sales: 15200, profit: 4560 },
  { date: "3 มี.ค.", sales: 18900, profit: 5670 },
  { date: "4 มี.ค.", sales: 21300, profit: 6390 },
];

const mockTopProducts: TopProduct[] = [
  { name: "กาแฟกระป๋อง", quantity: 156, revenue: 3900 },
  { name: "น้ำดื่ม", quantity: 234, revenue: 2340 },
  { name: "ขนมปัง", quantity: 89, revenue: 3115 },
  { name: "นม", quantity: 145, revenue: 2610 },
  { name: "มาม่า", quantity: 198, revenue: 1386 },
];

export function Reports() {
  const [dateRange, setDateRange] = useState("7days");

  const totalSales = mockSalesData.reduce((sum, day) => sum + day.sales, 0);
  const totalProfit = mockSalesData.reduce((sum, day) => sum + day.profit, 0);
  const profitMargin = ((totalProfit / totalSales) * 100).toFixed(1);

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h1 className="text-3xl">รายงาน</h1>
        <div className="flex items-center gap-3">
          <Calendar className="w-6 h-6 text-gray-600" />
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-4 py-3 text-lg border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500 touch-manipulation"
          >
            <option value="today">วันนี้</option>
            <option value="7days">7 วันล่าสุด</option>
            <option value="30days">30 วันล่าสุด</option>
            <option value="month">เดือนนี้</option>
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-white/20 rounded-lg">
              <DollarSign className="w-7 h-7" />
            </div>
            <div className="text-lg">ยอดขายรวม</div>
          </div>
          <div className="text-4xl font-bold">฿{totalSales.toLocaleString()}</div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-white/20 rounded-lg">
              <TrendingUp className="w-7 h-7" />
            </div>
            <div className="text-lg">กำไรขั้นต้น</div>
          </div>
          <div className="text-4xl font-bold">฿{totalProfit.toLocaleString()}</div>
          <div className="text-sm mt-2 opacity-90">อัตรากำไร {profitMargin}%</div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-white/20 rounded-lg">
              <Package className="w-7 h-7" />
            </div>
            <div className="text-lg">สินค้าขายดี</div>
          </div>
          <div className="text-4xl font-bold">{mockTopProducts.length}</div>
          <div className="text-sm mt-2 opacity-90">รายการ</div>
        </div>
      </div>

      {/* Sales Chart */}
      <div className="bg-white p-6 rounded-xl shadow-lg mb-6">
        <h2 className="text-xl mb-4">กราฟยอดขาย</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={mockSalesData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip
              formatter={(value: number) => `฿${value.toLocaleString()}`}
            />
            <Line
              type="monotone"
              dataKey="sales"
              stroke="#3b82f6"
              strokeWidth={3}
              name="ยอดขาย"
            />
            <Line
              type="monotone"
              dataKey="profit"
              stroke="#22c55e"
              strokeWidth={3}
              name="กำไร"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Top Products */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <h2 className="text-xl p-4 bg-gray-100">สินค้าขายดี</h2>
        
        {/* Mobile View */}
        <div className="md:hidden divide-y">
          {mockTopProducts.map((product, index) => (
            <div key={index} className="p-4">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <div className="font-medium text-lg">{product.name}</div>
                  <div className="text-sm text-gray-600">
                    ขายได้ {product.quantity} ชิ้น
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg text-blue-600 font-medium">
                    ฿{product.revenue.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-500">รายได้</div>
                </div>
              </div>
              <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full"
                  style={{
                    width: `${(product.quantity / mockTopProducts[0].quantity) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Desktop View */}
        <div className="hidden md:block">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-4 text-left">อันดับ</th>
                <th className="px-4 py-4 text-left">ชื่อสินค้า</th>
                <th className="px-4 py-4 text-right">จำนวนขาย</th>
                <th className="px-4 py-4 text-right">รายได้</th>
                <th className="px-4 py-4 text-left">สัดส่วน</th>
              </tr>
            </thead>
            <tbody>
              {mockTopProducts.map((product, index) => (
                <tr key={index} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-white ${
                        index === 0
                          ? "bg-yellow-500"
                          : index === 1
                          ? "bg-gray-400"
                          : index === 2
                          ? "bg-orange-600"
                          : "bg-gray-300"
                      }`}
                    >
                      {index + 1}
                    </div>
                  </td>
                  <td className="px-4 py-4 font-medium">{product.name}</td>
                  <td className="px-4 py-4 text-right text-lg">
                    {product.quantity}
                  </td>
                  <td className="px-4 py-4 text-right text-lg text-blue-600 font-medium">
                    ฿{product.revenue.toLocaleString()}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div
                          className="bg-blue-600 h-full rounded-full"
                          style={{
                            width: `${(product.quantity / mockTopProducts[0].quantity) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="text-sm text-gray-600 w-12">
                        {((product.quantity / mockTopProducts[0].quantity) * 100).toFixed(0)}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Summary */}
      <div className="bg-white rounded-xl shadow-lg mt-6 p-6">
        <h2 className="text-xl mb-4">สรุปสต๊อกคงเหลือ</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={[
              { category: "เครื่องดื่ม", stock: 123 },
              { category: "ขนม", stock: 89 },
              { category: "อาหาร", stock: 156 },
              { category: "อื่นๆ", stock: 67 },
            ]}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="category" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="stock" fill="#3b82f6" name="สต๊อกคงเหลือ" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
