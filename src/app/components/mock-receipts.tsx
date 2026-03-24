export const sampleReceipts = [
  {
    id: "1",
    receiptNumber: "INV00001",
    date: "2026-03-18 10:15",
    totalItems: 3,
    totalAmount: 120,
    status: "paid"
  },
  {
    id: "2",
    receiptNumber: "INV00002",
    date: "2026-03-18 11:20",
    totalItems: 2,
    totalAmount: 80,
    status: "paid"
  },
  {
    id: "3",
    receiptNumber: "INV00003",
    date: "2026-03-17 15:10",
    totalItems: 5,
    totalAmount: 300,
    status: "refund"
  },
  {
    id: "4",
    receiptNumber: "INV00004",
    date: "2026-03-17 18:30",
    totalItems: 1,
    totalAmount: 45,
    status: "paid"
  },
  {
    id: "5",
    receiptNumber: "INV00005",
    date: "2026-03-16 20:05",
    totalItems: 4,
    totalAmount: 200,
    status: "paid"
  }
];


export const sampleReceiptItems = {
  INV00001: [
    { name: "โค้ก", quantity: 2, price: 30 },
    { name: "เลย์", quantity: 1, price: 60 }
  ],

  INV00002: [
    { name: "กาแฟกระป๋อง", quantity: 1, price: 25 },
    { name: "น้ำดื่ม", quantity: 1, price: 10 }
  ],

  INV00003: [
    { name: "ข้าวกล่อง", quantity: 2, price: 60 },
    { name: "โอรีโอ", quantity: 3, price: 40 }
  ],

  INV00004: [
    { name: "แซนวิช", quantity: 1, price: 45 }
  ],

  INV00005: [
    { name: "นม", quantity: 2, price: 30 },
    { name: "โดนัท", quantity: 2, price: 40 }
  ]
};