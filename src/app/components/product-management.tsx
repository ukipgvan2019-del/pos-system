import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Save, X, Upload, Image as ImageIcon } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface Product {
  id: string
  name: string
  sku: string
  barcode: string
  price: number
  cost: number
  category: string
  reorderLevel: number
  imageUrl?: string
  imageFile?: File
}

const uploadImage = async (file: File) => {
  const fileName = Date.now() + "-" + file.name
  console.log("Uploading:", fileName)
  const { data, error } = await supabase
    .storage
    .from("products")
    .upload(fileName, file)

  if (error) {
    console.log("UPLOAD ERROR:", error)
    return null
  }

  console.log("UPLOAD SUCCESS")
  const { data: urlData } = supabase
    .storage
    .from("products")
    .getPublicUrl(fileName)
  console.log("IMAGE URL:", urlData.publicUrl)

  return urlData.publicUrl
}

export function ProductManagement() {

  const [products, setProducts] = useState<Product[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState<Partial<Product>>({})
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")

  const loadProducts = async () => {

    const { data, error } = await supabase
      .from("products")
      .select("*")

    if (error) {
      console.log(error)
    } else {

      const mapped = data.map((p:any) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        barcode: p.barcode,
        price: p.price ?? 0,
        cost: p.cost ?? 0,
        category: p.category,
        reorderLevel: p.reorder_level,
        imageUrl: p.image_url
        }))

      setProducts(mapped)
    }

  }


  const filteredProducts = products.filter((product) => {

  const matchSearch =
    product.name?.toLowerCase().includes(search.toLowerCase()) ||
    product.sku?.toLowerCase().includes(search.toLowerCase()) ||
    product.barcode?.toLowerCase().includes(search.toLowerCase())

  const matchCategory =
    categoryFilter === "" || product.category === categoryFilter

  return matchSearch && matchCategory
})



  useEffect(() => {
    loadProducts()
  }, [])

const handleEdit = (product: Product) => {
  setEditingId(product.id);
  setFormData({
    ...product,
    imageFile: undefined
  });
};

  const handleDelete = async (id: string) => {

    if (confirm("คุณต้องการลบสินค้านี้?")) {

      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", id)

      if (error) console.log(error)

      loadProducts()
    }
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {

    const file = e.target.files?.[0]

    if (!file) return

    setFormData({
      ...formData,
      imageFile: file
    })
  }

  const handleSave = async () => {

    let imageUrl: string | null | undefined = formData.imageUrl

    if (formData.imageFile) {
      imageUrl = await uploadImage(formData.imageFile)
    }

    if (editingId) {

      const { error } = await supabase
        .from("products")
        .update({
          name: formData.name,
          sku: formData.sku,
          barcode: formData.barcode,
          price: formData.price,
          cost: formData.cost,
          category: formData.category,
          reorder_level: formData.reorderLevel,
          image_url: imageUrl
        })
        .eq("id", editingId)

      if (error) console.log(error)

      setEditingId(null)

    } else {

      const { error } = await supabase
        .from("products")
        .insert({
          name: formData.name,
          sku: formData.sku,
          barcode: formData.barcode,
          price: formData.price,
          cost: formData.cost,
          category: formData.category,
          reorder_level: formData.reorderLevel,
          image_url: imageUrl
        })

      if (error) console.log(error)

    }

    setFormData({})
    setEditingId(null)
    setShowAddForm(false)

    loadProducts()
  }

  const handleCancel = () => {
    setEditingId(null)
    setShowAddForm(false)
    setFormData({})
  }

  return (

    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl">จัดการสินค้า</h1>
        <button
          onClick={() => setShowAddForm(true)}
             className="flex items-center gap-2 px-6 py-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700"
                        >
        <Plus className="w-6 h-6" />
            เพิ่มสินค้า
        </button>
      </div>

      {/* FILTER */}
      <div className="flex gap-3 mb-6">
      
      <input
        placeholder="ค้นหาสินค้า / SKU / Barcode"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="border px-4 py-2 rounded w-72"
      />

  <select
    value={categoryFilter}
    onChange={(e) => setCategoryFilter(e.target.value)}
    className="border px-4 py-2 rounded"
  >
    <option value="">ทุกหมวดหมู่</option>

    {[...new Set(products.map(p => p.category))].map((cat) => (
      <option key={cat} value={cat}>
        {cat}
      </option>
    ))}

  </select>

</div>

      

      {(showAddForm || editingId) && (

        <div className="bg-white p-6 rounded-xl shadow-lg mb-6">
          <h2 className="text-xl mb-4">
            {editingId ? "แก้ไขสินค้า" : "เพิ่มสินค้า"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">

              <label className="block mb-2">รูปภาพสินค้า</label>

              {(formData.imageUrl || formData.imageFile) && (
              <div className="relative w-32 h-32 rounded-xl overflow-hidden border-2 border-gray-300">
              <img
                src={
                  formData.imageFile
                    ? URL.createObjectURL(formData.imageFile)
                    : formData.imageUrl
                }
                alt="Preview"
                className="w-full h-full object-cover"
              />

              <button
                onClick={() =>
                  setFormData({
                    ...formData,
                    imageUrl: undefined,
                    imageFile: undefined
                  })
                }
                className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            )}
            
            <div className="flex-1">
              <label className="flex items-center gap-3 px-6 py-4 bg-gray-100 border-2 border-dashed border-gray-300 rounded-xl hover:bg-gray-200 cursor-pointer">
                <Upload className="w-6 h-6 text-gray-600" />
                <span className="text-lg text-gray-700">อัปโหลดรูปภาพ</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  />
              </label>
            </div>
          </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

  <div>
    <label className="block mb-2 font-medium">ชื่อสินค้า</label>
    <input
      value={formData.name || ""}
      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
      className="w-full border px-4 py-3 rounded-lg"
    />
  </div>

  <div>
    <label className="block mb-2 font-medium">SKU</label>
    <input
      value={formData.sku || ""}
      onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
      className="w-full border px-4 py-3 rounded-lg"
    />
  </div>

  <div>
    <label className="block mb-2 font-medium">Barcode</label>
    <input
      value={formData.barcode || ""}
      onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
      className="w-full border px-4 py-3 rounded-lg"
    />
  </div>

  <div>
    <label className="block mb-2 font-medium">หมวดหมู่</label>
    <input
      value={formData.category || ""}
      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
      className="w-full border px-4 py-3 rounded-lg"
    />
  </div>

  <div>
    <label className="block mb-2 font-medium">ราคาขาย</label>
    <input
      type="number"
      value={formData.price || ""}
      onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
      className="w-full border px-4 py-3 rounded-lg"
    />
  </div>

  <div>
    <label className="block mb-2 font-medium">ต้นทุน</label>
    <input
      type="number"
      value={formData.cost || ""}
      onChange={(e) => setFormData({ ...formData, cost: Number(e.target.value) })}
      className="w-full border px-4 py-3 rounded-lg"
    />
  </div>

  <div className="md:col-span-2">
    <label className="block mb-2 font-medium">จุดสั่งซื้อขั้นต่ำ</label>
    <input
      type="number"
      value={formData.reorderLevel || ""}
      onChange={(e) =>
        setFormData({
          ...formData,
          reorderLevel: Number(e.target.value)
        })
      }
      className="w-full border px-4 py-3 rounded-lg"
    />
  </div>

</div>
          </div>

          <div className="flex gap-3 mt-6">

            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl"
            >
              <Save className="w-5 h-5" />
              บันทึก
            </button>

            <button
              onClick={handleCancel}
              className="flex items-center gap-2 px-6 py-3 bg-gray-400 text-white rounded-xl"
            >
              <X className="w-5 h-5" />
              ยกเลิก
            </button>

          </div>

        </div>

      )}

      {/* Products Table */}
    <div className="bg-white rounded-xl shadow-lg overflow-x-auto">
        <table className="w-full">
<thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-4 text-left">รูปภาพ</th>
              <th className="px-4 py-4 text-left">SKU</th>
              <th className="px-4 py-4 text-left">ชื่อสินค้า</th>
              <th className="px-4 py-4 text-left">Barcode</th>
              <th className="px-4 py-4 text-left">หมวดหมู่</th>
              <th className="px-4 py-4 text-right">ราคาขาย</th>
              <th className="px-4 py-4 text-right">ต้นทุน</th>
              <th className="px-4 py-4 text-right">จุดสั่งซื้อ</th>
              <th className="px-4 py-4 text-center">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((product) => (
              <tr key={product.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-4">
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-gray-400" />
                    )}
                  </div>
                </td>
                <td className="px-4 py-4">{product.sku}</td>
                <td className="px-4 py-4">{product.name}</td>
                <td className="px-4 py-4">{product.barcode}</td>
                <td className="px-4 py-4">{product.category}</td>
                <td className="px-4 py-4 text-right">
                  ฿{product.price.toFixed(2)}
                </td>
                <td className="px-4 py-4 text-right">
                  ฿{product.cost.toFixed(2)}
                </td>
                <td className="px-4 py-4 text-right">{product.reorderLevel}</td>
                <td className="px-4 py-4">
                  <div className="flex gap-2 justify-center">
                    <button
                      onClick={() => handleEdit(product)}
                      className="p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-95 transition-transform touch-manipulation"
                    >
                      <Edit className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      className="p-3 bg-red-500 text-white rounded-lg hover:bg-red-600 active:scale-95 transition-transform touch-manipulation"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>

        </table>

      </div>

    </div>
  )
}