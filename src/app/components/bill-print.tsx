import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { supabase } from "../../lib/supabase";

export function BillPrint() {
  const { id } = useParams();
  const [receipt, setReceipt] = useState<any>(null);

  const formatMoney = (value: number) =>
    `฿${Number(value || 0).toLocaleString("th-TH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  useEffect(() => {
    const loadReceipt = async () => {
      const { data, error } = await supabase
        .from("sales")
        .select(`
          id,
          sale_no,
          total,
          subtotal,
          discount,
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
        .eq("id", id)
        .single();

      if (!error) {
        setReceipt(data);
      }
    };

    loadReceipt();
  }, [id]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("print") === "true" && receipt) {
      setTimeout(() => {
        window.print();
      }, 500);
    }
  }, [receipt]);

  if (!receipt) {
    return <div className="p-6">กำลังโหลดใบเสร็จ...</div>;
  }

  return (
    <>
      <style>{`
        @page {
          size: 80mm auto;
          margin: 4mm;
        }

        @media print {
          html, body {
            margin: 0;
            padding: 0;
            background: white;
          }

          .receipt-print {
            width: 72mm !important;
            margin: 0 auto !important;
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
          }

          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div
        className="receipt-print bg-white text-black"
        style={{
          width: "72mm",
          margin: "0 auto",
          padding: "8px 6px",
          fontSize: "12px",
          lineHeight: "1.4",
        }}
      >
        <div className="text-center mb-2">
          <div style={{ fontSize: "18px", fontWeight: "bold" }}>
            Gift Shop
          </div>
          <div style={{ fontSize: "12px" }}>ใบเสร็จรับเงิน</div>
        </div>

        <div
          style={{
            borderTop: "1px dashed #000",
            margin: "8px 0",
          }}
        />

        <div style={{ fontSize: "12px", marginBottom: "4px" }}>
          เลขที่: {receipt.sale_no}
        </div>
        <div style={{ fontSize: "12px", marginBottom: "4px" }}>
          วันที่: {new Date(receipt.created_at).toLocaleString("th-TH")}
        </div>
        <div style={{ fontSize: "12px", marginBottom: "4px" }}>
          วิธีชำระ: {receipt.payment_method}
        </div>

        <div
          style={{
            borderTop: "1px dashed #000",
            margin: "8px 0",
          }}
        />

        <table style={{ width: "100%", fontSize: "12px", marginBottom: "8px" }}>
          <thead>
            <tr>
              <th
                style={{
                  textAlign: "left",
                  paddingBottom: "4px",
                  borderBottom: "1px solid #ddd",
                }}
              >
                สินค้า
              </th>
              <th
                style={{
                  textAlign: "center",
                  paddingBottom: "4px",
                  borderBottom: "1px solid #ddd",
                  width: "40px",
                }}
              >
                จำนวน
              </th>
              <th
                style={{
                  textAlign: "right",
                  paddingBottom: "4px",
                  borderBottom: "1px solid #ddd",
                  width: "90px",
                }}
              >
                รวม
              </th>
            </tr>
          </thead>

          <tbody>
            {receipt.sale_items?.map((item: any) => (
              <tr key={item.id}>
                <td style={{ paddingTop: "6px", verticalAlign: "top" }}>
                  <div>{item.product_name}</div>
                  <div style={{ fontSize: "11px", color: "#555" }}>
                    {item.quantity} x {formatMoney(Number(item.price ?? 0))}
                  </div>
                </td>
                <td
                  style={{
                    textAlign: "center",
                    paddingTop: "6px",
                    verticalAlign: "top",
                  }}
                >
                  {item.quantity}
                </td>
                <td
                  style={{
                    textAlign: "right",
                    paddingTop: "6px",
                    verticalAlign: "top",
                    whiteSpace: "nowrap",
                  }}
                >
                  {formatMoney(Number(item.line_total ?? 0))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div
          style={{
            borderTop: "1px dashed #000",
            margin: "8px 0",
          }}
        />

        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
          <span>ยอดรวม</span>
          <span>{formatMoney(Number(receipt.subtotal ?? 0))}</span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
          <span>ส่วนลด</span>
          <span>{formatMoney(Number(receipt.discount ?? 0))}</span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontWeight: "bold",
            fontSize: "14px",
            marginTop: "6px",
          }}
        >
          <span>ยอดชำระ</span>
          <span>{formatMoney(Number(receipt.total ?? 0))}</span>
        </div>

        <div
          style={{
            borderTop: "1px dashed #000",
            margin: "10px 0 8px",
          }}
        />

        <div className="text-center" style={{ fontSize: "12px" }}>
          ขอบคุณที่ใช้บริการ
        </div>
      </div>
    </>
  );
}