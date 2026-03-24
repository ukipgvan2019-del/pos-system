import { useEffect, useMemo, useState } from "react"
import { Eye } from "lucide-react"
import { supabase } from "../../lib/supabase"

interface ReceiptItem {
  id: string
  product_name: string
  quantity: number
  price: number
  line_total: number
}

interface Receipt {
  id: string
  receiptNumber: string
  date: string
  createdAt: string
  totalItems: number
  totalAmount: number
  status: "paid" | "refund"
  paymentMethod?: string
  items?: ReceiptItem[]
}

export function Bill() {
  const getToday = () => {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, "0")
    const day = String(today.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [selectedReceipt, setSelectedReceipt] = useState<Receipt | null>(null)
  const [showDetail, setShowDetail] = useState(false)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)

  const [searchText, setSearchText] = useState("")
  const [selectedDate, setSelectedDate] = useState(getToday())
  const [selectedStatus, setSelectedStatus] = useState("all")

  const formatMoney = (value: number) =>
    `฿${Number(value || 0).toLocaleString("th-TH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`

  const formatDate = (value?: string | null) => {
    if (!value) return "-"
    return new Date(value).toLocaleString("th-TH", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getDateSearchText = (value?: string | null) => {
    if (!value) return ""

    const date = new Date(value)
    const day = String(date.getDate()).padStart(2, "0")
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const yearAD = String(date.getFullYear())
    const yearBE = String(date.getFullYear() + 543)

    return [
      `${day}/${month}/${yearBE}`,
      `${day}/${month}/${yearAD}`,
      `${day}/${month}`,
      `${month}/${yearBE}`,
      `${month}/${yearAD}`,
      `${yearBE}`,
      `${yearAD}`,
    ].join(" ")
  }

  const getDateValueForFilter = (value?: string | null) => {
    if (!value) return ""
    const date = new Date(value)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  const loadReceipts = async () => {
    setLoading(true)

    const { data: salesData, error: salesError } = await supabase
      .from("sales")
      .select(`
        id,
        sale_no,
        total,
        payment_method,
        created_at,
        sale_items (
          id,
          quantity
        )
      `)
      .order("created_at", { ascending: false })

    if (salesError) {
      console.error("loadReceipts error:", salesError)
      alert("โหลดข้อมูลใบเสร็จไม่สำเร็จ")
      setLoading(false)
      return
    }

    const mapped: Receipt[] =
      salesData?.map((sale: any) => ({
        id: sale.id,
        receiptNumber: sale.sale_no ?? "-",
        date: formatDate(sale.created_at),
        createdAt: sale.created_at,
        totalItems:
          sale.sale_items?.reduce(
            (sum: number, item: any) => sum + Number(item.quantity || 0),
            0
          ) ?? 0,
        totalAmount: Number(sale.total ?? 0),
        status: "paid",
        paymentMethod: sale.payment_method ?? "-",
      })) ?? []

    setReceipts(mapped)
    setLoading(false)
  }

  useEffect(() => {
    loadReceipts()
  }, [])

  const handleView = async (receipt: Receipt) => {
    setDetailLoading(true)
    setShowDetail(true)

    const { data: saleData, error: saleError } = await supabase
      .from("sales")
      .select(`
        id,
        sale_no,
        total,
        payment_method,
        created_at,
        sale_items (
          id,
          product_name,
          quantity,
          price,
          line_total
        )
      `)
      .eq("id", receipt.id)
      .single()

    if (saleError) {
      console.error("handleView error:", saleError)
      alert("โหลดรายละเอียดใบเสร็จไม่สำเร็จ")
      setShowDetail(false)
      setDetailLoading(false)
      return
    }

    const mappedReceipt: Receipt = {
      id: saleData.id,
      receiptNumber: saleData.sale_no ?? "-",
      date: formatDate(saleData.created_at),
      createdAt: saleData.created_at,
      totalItems:
        saleData.sale_items?.reduce(
          (sum: number, item: any) => sum + Number(item.quantity || 0),
          0
        ) ?? 0,
      totalAmount: Number(saleData.total ?? 0),
      status: "paid",
      paymentMethod: saleData.payment_method ?? "-",
      items:
        saleData.sale_items?.map((item: any) => ({
          id: item.id,
          product_name: item.product_name,
          quantity: Number(item.quantity ?? 0),
          price: Number(item.price ?? 0),
          line_total: Number(item.line_total ?? 0),
        })) ?? [],
    }

    setSelectedReceipt(mappedReceipt)
    setDetailLoading(false)
  }

  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      const keyword = searchText.trim().toLowerCase()
      const dateSearchText = getDateSearchText(r.createdAt).toLowerCase()

      const matchSearch =
        !keyword ||
        r.receiptNumber.toLowerCase().includes(keyword) ||
        dateSearchText.includes(keyword)

      const matchStatus =
        selectedStatus === "all" ||
        (selectedStatus === "paid" && r.status === "paid") ||
        (selectedStatus === "refund" && r.status === "refund")

      const matchDate =
        !selectedDate ||
        getDateValueForFilter(r.createdAt) === selectedDate

      return matchSearch && matchStatus && matchDate
    })
  }, [receipts, searchText, selectedStatus, selectedDate])

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-semibold">จัดการใบเสร็จ</h1>
      </div>

      <div className="flex gap-3 mb-6 flex-wrap">
        <input
          placeholder="ค้นหาเลขใบเสร็จ หรือ วัน/เดือน/ปี"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          className="border px-4 py-2 rounded-lg w-72"
        />

        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="border px-4 py-2 rounded-lg"
        />

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="border px-4 py-2 rounded-lg"
        >
          <option value="all">ทุกสถานะ</option>
          <option value="paid">จ่ายแล้ว</option>
          <option value="refund">คืนเงิน</option>
        </select>

        <button
          onClick={() => {
            setSearchText("")
            setSelectedDate(getToday())
            setSelectedStatus("all")
          }}
          className="px-4 py-2 bg-gray-200 rounded-lg"
        >
          ล้าง
        </button>
      </div>

      {showDetail && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-2xl rounded-xl p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold mb-4">รายละเอียดใบเสร็จ</h2>

            {detailLoading || !selectedReceipt ? (
              <div className="py-10 text-center text-gray-500">
                กำลังโหลดรายละเอียด...
              </div>
            ) : (
              <>
                <div className="space-y-2 mb-4">
                  <p>เลขใบเสร็จ : {selectedReceipt.receiptNumber}</p>
                  <p>วันที่ : {selectedReceipt.date}</p>
                  <p>
                    สถานะ :{" "}
                    {selectedReceipt.status === "paid" ? "จ่ายแล้ว" : "คืนเงิน"}
                  </p>
                  <p>วิธีชำระเงิน : {selectedReceipt.paymentMethod || "-"}</p>
                </div>

                <hr className="my-3" />

                <h3 className="font-semibold mb-2">รายการสินค้า</h3>

                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">สินค้า</th>
                      <th className="text-center py-2">จำนวน</th>
                      <th className="text-right py-2">ราคา</th>
                      <th className="text-right py-2">รวม</th>
                    </tr>
                  </thead>

                  <tbody>
                    {selectedReceipt.items?.length ? (
                      selectedReceipt.items.map((item) => (
                        <tr key={item.id} className="border-b last:border-b-0">
                          <td className="py-2">{item.product_name}</td>
                          <td className="text-center py-2">{item.quantity}</td>
                          <td className="text-right py-2">
                            {formatMoney(item.price)}
                          </td>
                          <td className="text-right py-2">
                            {formatMoney(item.line_total)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="text-center py-4 text-gray-500">
                          ไม่มีรายการสินค้า
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>

                <div className="text-right mt-4 font-semibold text-lg">
                  รวมทั้งหมด : {formatMoney(selectedReceipt.totalAmount)}
                </div>

                <button
                  onClick={() => {
                    setShowDetail(false)
                    setSelectedReceipt(null)
                  }}
                  className="mt-4 w-full bg-gray-200 py-2 rounded-lg hover:bg-gray-300"
                >
                  ปิด
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <div className="bg-white border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 text-left">เลขใบเสร็จ</th>
              <th className="p-3 text-left">วันที่</th>
              <th className="p-3 text-right">จำนวนสินค้า</th>
              <th className="p-3 text-right">ยอดรวม</th>
              <th className="p-3 text-center">สถานะ</th>
              <th className="p-3 text-center">ดู</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-gray-500">
                  กำลังโหลดข้อมูล...
                </td>
              </tr>
            ) : filteredReceipts.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-gray-500">
                  ไม่พบข้อมูลใบเสร็จ
                </td>
              </tr>
            ) : (
              filteredReceipts.map((r) => (
                <tr key={r.id} className="border-t hover:bg-gray-50">
                  <td className="p-3">{r.receiptNumber}</td>
                  <td className="p-3">{r.date}</td>
                  <td className="p-3 text-right">
                    {r.totalItems.toLocaleString("th-TH")}
                  </td>
                  <td className="p-3 text-right">{formatMoney(r.totalAmount)}</td>
                  <td className="p-3 text-center">
                    {r.status === "paid" ? "จ่ายแล้ว" : "คืนเงิน"}
                  </td>
                  <td className="p-3 text-center">
                    <button
                      onClick={() => handleView(r)}
                      className="p-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}