import { supabase } from "@/lib/supabase";

async function testConnection(){

const { data, error } = await supabase
.from("products")
.select("*")

console.log("DATA:", data)
console.log("ERROR:", error)

}

testConnection()