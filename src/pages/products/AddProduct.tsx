import { supabase } from "@/lib/supabase";

async function createProduct(product:any){

const { error } = await supabase
.from("products")
.insert({
 name: product.name,
 sku: product.sku,
 barcode: product.barcode,
 price: product.price,
 cost: product.cost,
 min_stock: product.min_stock
})

if(error){
 console.log(error)
}else{
 alert("เพิ่มสินค้าสำเร็จ")
}

}