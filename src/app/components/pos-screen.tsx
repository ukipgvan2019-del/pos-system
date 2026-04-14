import { useEffect, useMemo, useRef, useState } from "react";import {
  Search,
  Trash2,
  Scan,
  Image as ImageIcon,
  Wallet,
  QrCode,
  Upload,
  Pencil,
  X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";


interface Product {
  id: string;
  name: string;
  price: number;
  barcode: string;
  category: string;
  imageUrl?: string;
  stock: number;
}

interface CartItem extends Product {
  quantity: number;
}

type PaymentMethod = "cash" | "qr";

export function PosScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [discount, setDiscount] = useState(0);
  const [receivedAmount, setReceivedAmount] = useState<number>(0);
  const [scannedItems, setScannedItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");

  const [qrImageUrl, setQrImageUrl] = useState("");
  const [showQrModal, setShowQrModal] = useState(false);
  const [showQrManageModal, setShowQrManageModal] = useState(false);
  const [qrUploading, setQrUploading] = useState(false);

  const barcodeRef = useRef<HTMLInputElement | null>(null);
  const receiveRef = useRef<HTMLInputElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const quickAmounts = [100, 500, 1000];

  const formatNumber = (value: number) =>
    new Intl.NumberFormat("th-TH").format(value);

  const formatMoney = (value: number) =>
    `฿${Number(value || 0).toLocaleString("th-TH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const generateSaleNo = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const time = `${String(now.getHours()).padStart(2, "0")}${String(
      now.getMinutes()
    ).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
    return `SALE-${year}${month}${day}-${time}`;
  };

  const loadQrImage = async () => {
    const { data, error } = await supabase
      .from("settings")
      .select("id, qr_image_url")
      .eq("id", 1)
      .single();

    if (!error && data?.qr_image_url) {
      setQrImageUrl(data.qr_image_url);
    }
  };

  const openCashDrawer = () => {
    const esc = "\x1B";
    const drawer = esc + "p" + "\x00" + "\x19" + "\xFA";

    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    document.body.appendChild(iframe);

    iframe.contentWindow?.document.write(drawer);
    iframe.contentWindow?.print();
  };

  const saveQrImageUrl = async (imageUrl: string) => {
    const { error } = await supabase.from("settings").upsert(
      {
        id: 1,
        qr_image_url: imageUrl,
      },
      { onConflict: "id" }
    );

    if (error) {
      throw error;
    }

    setQrImageUrl(imageUrl);
  };

  const handleUploadQr = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setQrUploading(true);

      const fileExt = file.name.split(".").pop();
      const fileName = `qr-payment-${Date.now()}.${fileExt}`;
      const filePath = `payment-qr/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("settings")
        .upload(filePath, file, {
          upsert: true,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage.from("settings").getPublicUrl(filePath);

      if (!data?.publicUrl) {
        throw new Error("ไม่สามารถสร้าง URL รูป QR ได้");
      }

      await saveQrImageUrl(data.publicUrl);
      alert("อัปโหลด QR สำเร็จ");
    } catch (error: any) {
      console.error("handleUploadQr error:", error);
      alert(`อัปโหลด QR ไม่สำเร็จ: ${error?.message || "เกิดข้อผิดพลาด"}`);
    } finally {
      setQrUploading(false);
      e.target.value = "";
    }
  };

  const loadProducts = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("products")
      .select("id, name, price, barcode, category, image_url, stock")
      .order("name", { ascending: true });

    if (error) {
      console.error("loadProducts error:", error);
      alert("โหลดข้อมูลสินค้าไม่สำเร็จ");
      setLoading(false);
      return;
    }

    const mapped: Product[] =
      data?.map((item: any) => ({
        id: item.id,
        name: item.name,
        price: Number(item.price ?? 0),
        barcode: item.barcode ?? "",
        category: item.category ?? "-",
        imageUrl: item.image_url ?? undefined,
        stock: Number(item.stock ?? 0),
      })) ?? [];

    setProducts(mapped);
    setLoading(false);
  };

  useEffect(() => {
    loadProducts();
    loadQrImage();
  }, []);

  useEffect(() => {
    const savedCart = localStorage.getItem("pos_cart");
    const savedDiscount = localStorage.getItem("pos_discount");
    const savedReceivedAmount = localStorage.getItem("pos_received_amount");
    const savedPaymentMethod = localStorage.getItem("pos_payment_method");
    const savedScannedItems = localStorage.getItem("pos_scanned_items");

    if (savedCart) setCart(JSON.parse(savedCart));
    if (savedDiscount) setDiscount(Number(savedDiscount));
    if (savedReceivedAmount) setReceivedAmount(Number(savedReceivedAmount));
    if (savedPaymentMethod) setPaymentMethod(savedPaymentMethod as PaymentMethod);
    if (savedScannedItems) setScannedItems(JSON.parse(savedScannedItems));
  }, []);

  useEffect(() => {
    localStorage.setItem("pos_cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("pos_discount", String(discount));
  }, [discount]);

  useEffect(() => {
    localStorage.setItem("pos_received_amount", String(receivedAmount));
  }, [receivedAmount]);

  useEffect(() => {
    localStorage.setItem("pos_payment_method", paymentMethod);
  }, [paymentMethod]);

  useEffect(() => {
    localStorage.setItem("pos_scanned_items", JSON.stringify(scannedItems));
  }, [scannedItems]);

  const addScannedHistory = (product: Product) => {
    setScannedItems((prev) => {
      const withoutCurrent = prev.filter((item) => item.id !== product.id);
      return [product, ...withoutCurrent].slice(0, 8);
    });
  };

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      alert(`สินค้า ${product.name} หมดสต๊อก`);
      return;
    }

    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === product.id);

      if (existingItem) {
        if (existingItem.quantity >= product.stock) {
          alert(`สินค้า ${product.name} มีในสต๊อกไม่พอ`);
          return prevCart;
        }

        return prevCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...prevCart, { ...product, quantity: 1 }];
    });

    addScannedHistory(product);
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prevCart) =>
      prevCart
        .map((item) => {
          if (item.id !== id) return item;

          const nextQty = item.quantity + delta;

          if (delta > 0 && nextQty > item.stock) {
            alert(`สินค้า ${item.name} มีในสต๊อกไม่พอ`);
            return item;
          }

          return {
            ...item,
            quantity: Math.max(0, nextQty),
          };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
    setDiscount(0);
    setReceivedAmount(0);
    setPaymentMethod("cash");
    localStorage.removeItem("pos_cart");
    localStorage.removeItem("pos_discount");
    localStorage.removeItem("pos_received_amount");
    localStorage.removeItem("pos_payment_method");
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const vat = 0;
  const safeDiscount = Math.max(0, discount);
  const total = Math.max(0, subtotal - safeDiscount);
  const change = Math.max(0, receivedAmount - total);

  const searchResults = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    if (!keyword) return [];

    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(keyword) ||
        product.barcode.toLowerCase().includes(keyword) ||
        product.category.toLowerCase().includes(keyword)
    );
  }, [products, searchQuery]);

  const handleScan = () => {
  const barcode = barcodeInput.trim();

  if (!barcode) {
    barcodeRef.current?.blur();
    return;
  }

  const foundProduct = products.find((p) => p.barcode === barcode);

  if (!foundProduct) {
    barcodeRef.current?.blur();

    setTimeout(() => {
      alert("ไม่พบสินค้าจากบาร์โค้ดนี้");
    }, 200);

    return;
  }

  addToCart(foundProduct);
  setBarcodeInput("");

  setTimeout(() => {
    barcodeRef.current?.blur();
  }, 50);
};

  const canPay =
    cart.length > 0 &&
    !paying &&
    (paymentMethod === "qr" || receivedAmount >= total);

  const handlePay = async () => {
    if (cart.length === 0) return;

    if (paymentMethod === "cash" && receivedAmount < total) {
      alert("จำนวนเงินรับไม่เพียงพอ");
      return;
    }

    try {
      setPaying(true);

      const saleNo = generateSaleNo();

      for (const item of cart) {
        const latestProduct = products.find((p) => p.id === item.id);

        if (!latestProduct) {
          throw new Error(`ไม่พบสินค้า ${item.name}`);
        }

        if (latestProduct.stock < item.quantity) {
          throw new Error(`สินค้า ${item.name} มีสต๊อกไม่พอ`);
        }
      }

      const { data: saleData, error: salesError } = await supabase
        .from("sales")
        .insert({
          sale_no: saleNo,
          subtotal,
          vat,
          discount: safeDiscount,
          total,
          received_amount: paymentMethod === "cash" ? receivedAmount : total,
          change_amount: paymentMethod === "cash" ? change : 0,
          payment_method: paymentMethod === "cash" ? "เงินสด" : "สแกนจ่าย",
        })
        .select("id, sale_no")
        .single();

      if (salesError) {
        throw salesError;
      }

      const saleItemsPayload = cart.map((item) => ({
        sale_id: saleData.id,
        product_id: item.id,
        product_name: item.name,
        price: item.price,
        quantity: item.quantity,
        line_total: item.price * item.quantity,
      }));

      const { error: saleItemsError } = await supabase
        .from("sale_items")
        .insert(saleItemsPayload);

      if (saleItemsError) {
        throw saleItemsError;
      }

      for (const item of cart) {
        const latestProduct = products.find((p) => p.id === item.id);
        if (!latestProduct) continue;

        const newStock = latestProduct.stock - item.quantity;

        const { error: updateError } = await supabase
          .from("products")
          .update({
            stock: newStock,
            updated_at: new Date().toISOString(),
          })
          .eq("id", item.id);

        if (updateError) {
          throw updateError;
        }

        const { error: movementError } = await supabase
          .from("stock_movements")
          .insert({
            product_id: item.id,
            type: "ขาย",
            quantity: -item.quantity,
          });

        if (movementError) {
          throw movementError;
        }
      }

      setShowQrModal(false);
      // เปิดหน้าปริ้นใบเสร็จ
      window.open(`/bill-print/${saleData.id}?print=true`, "_blank");

      setTimeout(() => {
        openCashDrawer();
      }, 500);

      alert(`ชำระเงินสำเร็จ\nเลขที่บิล: ${saleData.sale_no}`);
      clearCart();
      await loadProducts();

    } catch (error: any) {
      console.error("handlePay error:", error);

      let errorMessage = "ชำระเงินไม่สำเร็จ";

      if (error?.message) {
        errorMessage = error.message;
      } else if (error?.details) {
        errorMessage = error.details;
      } else if (error?.hint) {
        errorMessage = error.hint;
      } else {
        try {
          errorMessage = JSON.stringify(error);
        } catch {
          errorMessage = "ชำระเงินไม่สำเร็จ";
        }
      }

      alert(`ชำระเงินไม่สำเร็จ: ${errorMessage}`);
    } finally {
      setPaying(false);
    }
  };

  return (
    <>
      <div className="h-full flex flex-col md:flex-row bg-gray-50">
        <div className="flex-1 flex flex-col p-4 overflow-hidden">
          <div className="mb-4 space-y-3">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-6 h-6" />
              <input
                ref={searchRef}
                type="text"
                placeholder="ค้นหาสินค้า..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.blur();

                    setTimeout(() => {
                      searchRef.current?.blur();
                    }, 50);
                  }
                }}
                className="w-full pl-14 pr-4 py-4 text-lg border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Scan className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-6 h-6" />
                <input
                  ref={barcodeRef}
                  type="text"
                  placeholder="สแกนบาร์โค้ด..."
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      e.currentTarget.blur();

                      setTimeout(() => {
                        handleScan();
                      }, 50);
                    }
                  }}
                  className="w-full pl-14 pr-4 py-4 text-lg border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                onClick={() => {
                  handleScan();
                  barcodeRef.current?.blur();
                }}
                className="px-8 bg-blue-600 text-white rounded-xl hover:bg-blue-700 active:scale-95 transition-transform"
              >
                สแกน
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-6">
            <div className="bg-white rounded-2xl shadow p-3">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-semibold text-gray-700">
                  รายการในตะกร้า
                </h2>
                <span className="text-xs text-gray-400">{cart.length} รายการ</span>
              </div>

              {cart.length === 0 ? (
                <div className="text-xs text-gray-400">
                  ยังไม่มีสินค้าในตะกร้า
                </div>
              ) : (
                <div className="space-y-2">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 border-b last:border-b-0 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm text-gray-800 font-medium">
                          {item.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {formatMoney(item.price)} / ชิ้น
                        </div>
                      </div>

                      <div className="text-sm font-semibold text-blue-600 whitespace-nowrap">
                        {formatMoney(item.price * item.quantity)}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-7 h-7 rounded-md bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-sm"
                        >
                          -
                        </button>

                        <div className="min-w-[32px] text-center text-sm font-medium">
                          {item.quantity}
                        </div>

                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-7 h-7 rounded-md bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center text-sm"
                        >
                          +
                        </button>

                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="w-7 h-7 rounded-md bg-red-500 hover:bg-red-600 text-white flex items-center justify-center text-xs ml-1"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {loading ? (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-500">
                กำลังโหลดข้อมูลสินค้า...
              </div>
            ) : (
              <>
                {searchQuery.trim() !== "" && (
                  <div className="bg-white rounded-2xl shadow p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xl font-semibold">ผลการค้นหา</h2>
                      <span className="text-sm text-gray-500">
                        {searchResults.length} รายการ
                      </span>
                    </div>

                    {searchResults.length === 0 ? (
                      <div className="text-gray-400 text-center py-8">
                        ไม่พบสินค้า
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                        {searchResults.map((product) => (
                          <button
                            key={product.id}
                            onClick={() => addToCart(product)}
                            className="bg-gray-50 p-3 rounded-xl border hover:shadow-md active:scale-95 transition-all flex flex-col text-left"
                          >
                            <div className="w-full aspect-square mb-3 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                              {product.imageUrl ? (
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageIcon className="w-12 h-12 text-gray-400" />
                              )}
                            </div>

                            <div className="text-xs text-gray-500 mb-1">
                              {product.category}
                            </div>
                            <div className="font-medium mb-1 text-sm line-clamp-2">
                              {product.name}
                            </div>
                            <div className="text-xs text-gray-500 mb-2">
                              คงเหลือ {product.stock}
                            </div>
                            <div className="text-lg text-blue-600 font-semibold mt-auto">
                              {formatMoney(product.price)}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-white rounded-2xl shadow p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold">รายการที่สแกนล่าสุด</h2>
                    <span className="text-sm text-gray-500">
                      {scannedItems.length} รายการ
                    </span>
                  </div>

                  {scannedItems.length === 0 ? (
                    <div className="text-gray-400 text-center py-12">
                      ยังไม่มีสินค้าที่สแกนหรือเลือก
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {scannedItems.map((product) => (
                        <button
                          key={product.id}
                          onClick={() => addToCart(product)}
                          className="bg-gray-50 p-3 rounded-xl border hover:shadow-md active:scale-95 transition-all flex flex-col text-left"
                        >
                          <div className="w-full aspect-square mb-3 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                            {product.imageUrl ? (
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="w-12 h-12 text-gray-400" />
                            )}
                          </div>

                          <div className="text-xs text-gray-500 mb-1">
                            {product.category}
                          </div>
                          <div className="font-medium mb-1 text-sm line-clamp-2">
                            {product.name}
                          </div>
                          <div className="text-xs text-gray-500 mb-2">
                            คงเหลือ {product.stock}
                          </div>
                          <div className="text-lg text-blue-600 font-semibold mt-auto">
                            {formatMoney(product.price)}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="w-full md:w-[32rem] lg:w-[34rem] bg-white shadow-2xl flex flex-col h-screen">
          <div className="bg-blue-600 text-white p-4 flex justify-between items-center">
            <h2 className="text-xl font-semibold">ตะกร้าสินค้า</h2>
            <button
              onClick={clearCart}
              className="p-2 hover:bg-blue-700 rounded-lg active:scale-95 transition-transform"
            >
              <Trash2 className="w-6 h-6" />
            </button>
          </div>

          <div className="border-t bg-white p-4 space-y-4 sticky bottom-0">
            <div className="space-y-2">
              <div className="flex justify-between text-lg">
                <span>ยอดรวม:</span>
                <span>{formatMoney(subtotal)}</span>
              </div>

              <div className="flex justify-between text-lg">
                <span>VAT:</span>
                <span>{formatMoney(vat)}</span>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-lg min-w-[70px]">ส่วนลด:</label>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  className="flex-1 px-4 py-3 text-lg border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500"
                  placeholder="0"
                />
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between text-2xl font-semibold">
                <span>ยอดชำระ:</span>
                <span className="text-blue-600">{formatMoney(total)}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-lg font-medium">วิธีชำระเงิน</label>

                <button
                  onClick={() => setShowQrManageModal(true)}
                  className="flex items-center gap-2 px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg"
                >
                  <Pencil className="w-4 h-4" />
                  จัดการ QR
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    setPaymentMethod("cash");
                    setShowQrModal(false);
                  }}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 transition ${
                    paymentMethod === "cash"
                      ? "border-blue-600 bg-blue-50 text-blue-600"
                      : "border-gray-300 bg-white text-gray-700"
                  }`}
                >
                  <Wallet className="w-5 h-5" />
                  เงินสด
                </button>

                <button
                  onClick={() => {
                    setPaymentMethod("qr");
                    setReceivedAmount(0);

                    if (!qrImageUrl) {
                      alert("ยังไม่ได้ตั้งค่า QR กรุณาอัปโหลดก่อน");
                      setShowQrManageModal(true);
                      return;
                    }

                    setShowQrModal(true);
                  }}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 transition ${
                    paymentMethod === "qr"
                      ? "border-blue-600 bg-blue-50 text-blue-600"
                      : "border-gray-300 bg-white text-gray-700"
                  }`}
                >
                  <QrCode className="w-5 h-5" />
                  สแกนจ่าย
                </button>
              </div>
            </div>

            {paymentMethod === "cash" ? (
              <div>
                <label className="text-lg block mb-2">รับเงิน:</label>
                <input
                  ref={receiveRef}
                  type="text"
                  value={receivedAmount ? formatNumber(receivedAmount) : ""}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/,/g, "");
                    if (!isNaN(Number(raw))) {
                      setReceivedAmount(Number(raw));
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      receiveRef.current?.blur();
                    }
                  }}
                  className="w-full px-4 py-4 text-xl border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500"
                  placeholder="0"
                />

                <div className="grid grid-cols-3 gap-2 mt-2">
                  {quickAmounts.map((amount) => (
                    <button
                      key={amount}
                      onClick={() => setReceivedAmount(amount)}
                      className="py-3 bg-gray-200 rounded-lg hover:bg-gray-300 active:scale-95 transition-transform"
                    >
                      {formatMoney(amount)}
                    </button>
                  ))}
                </div>

                {receivedAmount >= total && total > 0 && (
                  <div className="flex justify-between text-xl text-green-600 pt-3">
                    <span>เงินทอน:</span>
                    <span>{formatMoney(change)}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50 p-4 text-center">
                {qrImageUrl ? (
                  <>
                    <div className="flex justify-center mb-3">
                      <img
                        src={qrImageUrl}
                        alt="QR Payment"
                        className="w-32 h-32 object-contain rounded-xl border bg-white p-2"
                      />
                    </div>
                    <div className="font-medium text-blue-700">พร้อมสแกนจ่าย</div>
                    <div className="text-sm text-gray-600 mt-1">
                      กดปุ่มด้านล่างเพื่อเปิด QR ขนาดใหญ่
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-center mb-2">
                      <QrCode className="w-10 h-10 text-blue-600" />
                    </div>
                    <div className="font-medium text-blue-700">ยังไม่ได้ตั้งค่า QR</div>
                    <div className="text-sm text-gray-600 mt-1">
                      กรุณาอัปโหลด QR ก่อนใช้งาน
                    </div>
                  </>
                )}
              </div>
            )}

            <button
              disabled={!canPay}
              onClick={() => {
                if (paymentMethod === "qr") {
                  if (!qrImageUrl) {
                    alert("ยังไม่ได้ตั้งค่า QR");
                    return;
                  }
                  setShowQrModal(true);
                  return;
                }

                handlePay();
              }}
              className="w-full py-5 text-xl bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed active:scale-95 transition-transform"
            >
              {paying
                ? "กำลังชำระเงิน..."
                : paymentMethod === "cash"
                ? "ชำระเงินสด"
                : "แสดง QR ชำระเงิน"}
            </button>
          </div>
        </div>
      </div>

      {showQrModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 relative">
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-xl"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-4">
              <h2 className="text-2xl font-semibold">สแกนจ่าย</h2>
              <p className="text-gray-500 mt-1">กรุณาสแกน QR เพื่อชำระเงิน</p>
            </div>

            <div className="flex justify-center mb-4">
              {qrImageUrl ? (
                <img
                  src={qrImageUrl}
                  alt="QR Payment"
                  className="w-72 h-72 object-contain rounded-2xl border p-3 bg-white"
                />
              ) : (
                <div className="w-72 h-72 rounded-2xl border-2 border-dashed flex items-center justify-center text-gray-400">
                  ยังไม่มีรูป QR
                </div>
              )}
            </div>

            <div className="text-center mb-6">
              <div className="text-gray-500">ยอดชำระ</div>
              <div className="text-4xl font-bold text-blue-600">
                {formatMoney(total)}
              </div>
            </div>

            <button
              onClick={handlePay}
              disabled={paying}
              className="w-full py-4 bg-green-600 text-white rounded-2xl hover:bg-green-700 disabled:bg-gray-300"
            >
              {paying ? "กำลังบันทึก..." : "ยืนยันว่าชำระแล้ว"}
            </button>
          </div>
        </div>
      )}

      {showQrManageModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-6 relative">
            <button
              onClick={() => setShowQrManageModal(false)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-2xl font-semibold mb-4">จัดการ QR รับเงิน</h2>

            <div className="space-y-4">
              <div className="rounded-2xl border bg-gray-50 p-4">
                <div className="text-sm text-gray-500 mb-3">QR ปัจจุบัน</div>

                {qrImageUrl ? (
                  <div className="flex justify-center">
                    <img
                      src={qrImageUrl}
                      alt="Current QR"
                      className="w-64 h-64 object-contain rounded-2xl border bg-white p-3"
                    />
                  </div>
                ) : (
                  <div className="h-48 rounded-2xl border-2 border-dashed flex items-center justify-center text-gray-400">
                    ยังไม่มีรูป QR
                  </div>
                )}
              </div>

              <label className="w-full flex items-center justify-center gap-2 px-4 py-4 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 cursor-pointer">
                <Upload className="w-5 h-5" />
                {qrUploading ? "กำลังอัปโหลด..." : "อัปโหลด / เปลี่ยน QR"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadQr}
                  className="hidden"
                  disabled={qrUploading}
                />
              </label>

              <button
                onClick={() => setShowQrManageModal(false)}
                className="w-full py-3 bg-gray-200 rounded-2xl hover:bg-gray-300"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}