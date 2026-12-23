// Receipt and stock operations, ported from the original backend function.
/* eslint-disable @typescript-eslint/no-explicit-any */

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

interface ReceiptItem {
  itemName: string;
  qty: number;
  price: number;
  total: number;
  reason?: string;
  salePrice?: number;
}

interface RequestBody {
  action: "create" | "update" | "delete" | "pay_due" | "rename_item" | "delete_item";
  receipt_id?: string;
  type?: "purchase" | "sales" | "adjustment" | "increase" | "reduce";
  items?: ReceiptItem[];
  totalAmount?: number;
  customer_id?: string | null;
  supplier_id?: string | null;
  paid_amount?: number;
  due_amount?: number;
  due_date?: string | null;
  amount?: number;
  payment_method?: string;
  note?: string;
  old_name?: string;
  new_name?: string;
  new_stock?: number;
  item_name?: string;
}

export async function handleManageReceipt(req: Request): Promise<Response> {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }
    const { supabaseAdmin: adminClient } = await import("@/integrations/supabase/client.server");
    const supabaseAdmin: any = adminClient;

    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (userError || !userData?.user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }
    const userId = userData.user.id as string;

    // Get user's shop_id
    const { data: membership } = await supabaseAdmin
      .from("shop_members")
      .select("shop_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .limit(1)
      .single();
    const shopId = membership?.shop_id || null;

    const body: RequestBody = await req.json();
    const { action } = body;

    if (action === "create") {
      return await handleCreate(supabaseAdmin, body, userId, shopId);
    } else if (action === "update") {
      return await handleUpdate(supabaseAdmin, body, shopId, userId);
    } else if (action === "delete") {
      return await handleDelete(supabaseAdmin, body, shopId);
    } else if (action === "pay_due") {
      return await handlePayDue(supabaseAdmin, body, shopId);
    } else if (action === "rename_item") {
      return await handleRenameItem(supabaseAdmin, body, shopId, userId);
    } else if (action === "delete_item") {
      return await handleDeleteItem(supabaseAdmin, body, shopId);
    } else {
      return jsonResponse({ error: "Invalid action" }, 400);
    }
  } catch (err) {
    console.error("manage-receipt error:", err);
    return jsonResponse({ error: (err as Error).message || "Internal error" }, 500);
  }
}

// ─── HELPERS ────────────────────────────────────────────────────────

async function getOrCreateProduct(
  db: any,
  itemName: string,
  shopId: string | null,
  userId: string
) {
  if (!shopId) throw new Error("shop_id is required for all operations");

  const { data: product } = await db
    .from("products")
    .select("id, current_stock, avg_cost, price")
    .eq("name", itemName)
    .eq("shop_id", shopId)
    .maybeSingle();

  if (product) return product;

  const { data: newProduct, error } = await db
    .from("products")
    .insert({
      name: itemName,
      current_stock: 0,
      avg_cost: 0,
      price: 0,
      user_id: userId,
      shop_id: shopId,
    })
    .select("id, current_stock, avg_cost, price")
    .single();

  if (error) throw new Error(`Failed to create product ${itemName}: ${error.message}`);
  return newProduct;
}

function isPurchaseType(type: string) {
  return type === "purchase" || type === "increase" || type === "return_in";
}

function isSalesType(type: string) {
  return (
    type === "sales" ||
    type === "reduce" ||
    type === "adjustment" ||
    type === "damage" ||
    type === "return_out"
  );
}

// Signed inventory effect for a transaction type.
// +qty for stock-in, -qty for stock-out, 0 for unknown.
function getInventoryDelta(type: string, qty: number): number {
  if (isPurchaseType(type)) return qty;
  if (isSalesType(type)) return -qty;
  return 0;
}

async function applyStockEffect(
  db: any,
  type: string,
  item: ReceiptItem,
  shopId: string | null,
  userId: string
) {
  const product = await getOrCreateProduct(db, item.itemName, shopId, userId);
  let newStock = product.current_stock;
  let newAvgCost = product.avg_cost;

  if (isPurchaseType(type)) {
    // Weighted average cost
    const oldValue = product.current_stock * product.avg_cost;
    const newValue = item.qty * item.price;
    const totalQty = product.current_stock + item.qty;
    newAvgCost = totalQty > 0 ? (oldValue + newValue) / totalQty : item.price;
    newStock += item.qty;
  } else if (isSalesType(type)) {
    newStock -= item.qty; // negative stock allowed by shop owner's choice
    // avg_cost unchanged for sales
  }

  const { error } = await db
    .from("products")
    .update({
      current_stock: newStock,
      avg_cost: newAvgCost,
      ...(isPurchaseType(type) && Number(item.salePrice) > 0 ? { price: Number(item.salePrice) } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", product.id);

  if (error) throw new Error(`Failed to update stock for ${item.itemName}: ${error.message}`);
}

async function reverseStockEffect(db: any, type: string, item: ReceiptItem, shopId: string) {
  if (!shopId) throw new Error("shop_id is required for stock reversal");

  const { data: product } = await db
    .from("products")
    .select("id, current_stock, avg_cost")
    .eq("name", item.itemName)
    .eq("shop_id", shopId)
    .maybeSingle();

  if (!product) return; // product was deleted, nothing to reverse

  let newStock = product.current_stock;
  let newAvgCost = product.avg_cost;

  if (isPurchaseType(type)) {
    // Reverse: remove the purchased qty and recalculate avg_cost
    newStock -= item.qty;
    if (newStock > 0) {
      const oldValue = product.current_stock * product.avg_cost;
      const removedValue = item.qty * item.price;
      newAvgCost = (oldValue - removedValue) / newStock;
      if (newAvgCost < 0) newAvgCost = 0;
    } else {
      newStock = 0;
      newAvgCost = 0;
    }
  } else if (isSalesType(type)) {
    // Reverse sale: add stock back
    newStock += item.qty;
    // avg_cost unchanged
  }

  const { error } = await db
    .from("products")
    .update({
      current_stock: newStock,
      avg_cost: newAvgCost,
      updated_at: new Date().toISOString(),
    })
    .eq("id", product.id);

  if (error) throw new Error(`Failed to reverse stock for ${item.itemName}: ${error.message}`);
}

// ─── ACTIONS ────────────────────────────────────────────────────────

async function handleCreate(
  db: any,
  body: RequestBody,
  userId: string,
  shopId: string | null
) {
  const { type, items, totalAmount, customer_id, supplier_id, paid_amount, due_amount, due_date } = body;

  if (!shopId) return jsonResponse({ error: "shop_id is required" }, 400);
  if (!type || !items || items.length === 0) {
    return jsonResponse({ error: "type and items are required" }, 400);
  }

  // Validate items
  for (const item of items) {
    if (!item.itemName?.trim()) return jsonResponse({ error: "Item name is required" }, 400);
    if (item.qty <= 0) return jsonResponse({ error: `Qty must be > 0 for ${item.itemName}` }, 400);
    if (item.price <= 0) return jsonResponse({ error: `Price must be > 0 for ${item.itemName}` }, 400);
  }

  // Issue #4: Validate paid_amount <= totalAmount server-side
  const effectivePaid = paid_amount || 0;
  if (totalAmount !== undefined && effectivePaid > totalAmount) {
    return jsonResponse({ error: `Paid amount (${effectivePaid}) cannot exceed total (${totalAmount})` }, 400);
  }

  // Sales may precede stock entries. Manual stock reductions still need available stock.
  if (type !== "sales" && isSalesType(type)) {
    // Aggregate quantities per item in case same item appears multiple times
    const qtyByItem = new Map<string, number>();
    for (const item of items) {
      qtyByItem.set(item.itemName, (qtyByItem.get(item.itemName) || 0) + item.qty);
    }
    for (const [itemName, totalQty] of qtyByItem) {
      const { data: product } = await db
        .from("products")
        .select("current_stock")
        .eq("name", itemName)
        .eq("shop_id", shopId)
        .maybeSingle();
      const available = product?.current_stock ?? 0;
      if (available < totalQty) {
        return jsonResponse({ error: `Insufficient stock for ${itemName}. Available: ${available}, Requested: ${totalQty}` }, 400);
      }
    }
  }

  const now = new Date();
  const date = now.toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
  const time = now.toLocaleTimeString("en-US", { timeZone: "Asia/Colombo", hour12: true });

  // 1. Insert receipt
  const { data: receipt, error: receiptError } = await db
    .from("receipts")
    .insert({
      type,
      total_amount: totalAmount,
      date,
      time,
      user_id: userId,
      shop_id: shopId,
      customer_id: customer_id || null,
      supplier_id: supplier_id || null,
      paid_amount: effectivePaid,
      due_amount: due_amount || 0,
      due_date: due_date || null,
    })
    .select()
    .single();

  if (receiptError) throw new Error(`Failed to create receipt: ${receiptError.message}`);

  // 2. Insert receipt items
  const itemsToInsert = items.map((item) => ({
    receipt_id: receipt.id,
    item_name: item.itemName,
    qty: item.qty,
    price: item.price,
    total: item.total,
    reason: item.reason || null,
  }));

  const { data: insertedItems, error: itemsError } = await db
    .from("receipt_items")
    .insert(itemsToInsert)
    .select();

  if (itemsError) {
    // Rollback receipt
    await db.from("receipts").delete().eq("id", receipt.id);
    throw new Error(`Failed to create receipt items: ${itemsError.message}`);
  }

  // 3. Apply stock effects
  try {
    for (const item of items) {
      await applyStockEffect(db, type!, item, shopId, userId);
    }
  } catch (stockError) {
    // Rollback: delete items and receipt
    await db.from("receipt_items").delete().eq("receipt_id", receipt.id);
    await db.from("receipts").delete().eq("id", receipt.id);
    throw stockError;
  }

  // Build response
  const result = {
    id: receipt.id,
    type: receipt.type,
    totalAmount: Number(receipt.total_amount),
    date: receipt.date,
    time: receipt.time,
    customer_id: receipt.customer_id,
    supplier_id: receipt.supplier_id,
    paid_amount: Number(receipt.paid_amount || 0),
    due_amount: Number(receipt.due_amount || 0),
    due_date: receipt.due_date,
    items: items.map((item, index) => ({
      id: insertedItems[index].id,
      unit: insertedItems[index].unit ?? "kg",
      itemName: item.itemName,
      qty: item.qty,
      price: item.price,
      total: item.total,
      reason: item.reason,
    })),
  };

  return jsonResponse(result);
}

async function handleUpdate(db: any, body: RequestBody, shopId: string | null, userId?: string) {
  const { receipt_id, type, items, totalAmount } = body;

  if (!receipt_id) return jsonResponse({ error: "receipt_id is required" }, 400);
  if (!shopId) return jsonResponse({ error: "shop_id is required" }, 400);
  if (!type || !items || items.length === 0) {
    return jsonResponse({ error: "type and items are required" }, 400);
  }

  // Validate items
  for (const item of items) {
    if (!item.itemName?.trim()) return jsonResponse({ error: "Item name is required" }, 400);
    if (item.qty <= 0) return jsonResponse({ error: `Qty must be > 0 for ${item.itemName}` }, 400);
    if (item.price < 0) return jsonResponse({ error: `Price must be >= 0 for ${item.itemName}` }, 400);
  }

  // 1. Fetch old receipt + items
  const { data: oldReceipt, error: fetchError } = await db
    .from("receipts")
    .select("*, receipt_items(*)")
    .eq("id", receipt_id)
    .single();

  if (fetchError || !oldReceipt) {
    return jsonResponse({ error: "Receipt not found" }, 404);
  }

  if (oldReceipt.shop_id !== shopId) {
    return jsonResponse({ error: "Unauthorized: receipt does not belong to your shop" }, 403);
  }

  const oldItems: ReceiptItem[] = oldReceipt.receipt_items.map((ri: any) => ({
    itemName: ri.item_name,
    qty: Number(ri.qty),
    price: Number(ri.price),
    total: Number(ri.total),
  }));
  const oldType = oldReceipt.type as string;

  if (type !== "sales") {
    // 2. SIMULATE the net stock delta per product BEFORE touching the DB.
    //    delta = -oldEffect + newEffect, aggregated by itemName.
    const deltaByItem = new Map<string, number>();
    for (const it of oldItems) {
      deltaByItem.set(
        it.itemName,
        (deltaByItem.get(it.itemName) || 0) - getInventoryDelta(oldType, it.qty),
      );
    }
    for (const it of items) {
      deltaByItem.set(
        it.itemName,
        (deltaByItem.get(it.itemName) || 0) + getInventoryDelta(type!, it.qty),
      );
    }

    // Fetch current stock for every affected product and check none would go negative
    const affectedNames = Array.from(deltaByItem.keys());
    const { data: affectedProducts } = await db
      .from("products")
      .select("name, current_stock")
      .eq("shop_id", shopId)
      .in("name", affectedNames);

    const stockByName = new Map<string, number>(
      (affectedProducts ?? []).map((p: any) => [p.name, Number(p.current_stock)]),
    );

    for (const [name, delta] of deltaByItem) {
      const current = stockByName.get(name) ?? 0;
      const simulated = current + delta;
      if (simulated < 0) {
        return jsonResponse(
          {
            error: `Insufficient stock for ${name}. Available: ${current}, edit would result in ${simulated}.`,
          },
          400,
        );
      }
    }
  }

  // 3. Reverse old stock effects (snapshot for rollback)
  const reversed: ReceiptItem[] = [];
  try {
    for (const item of oldItems) {
      await reverseStockEffect(db, oldType, item, shopId);
      reversed.push(item);
    }
  } catch (e) {
    // Re-apply anything we already reversed to restore original stock
    for (const item of reversed) {
      try { await applyStockEffect(db, oldType, item, shopId, userId || oldReceipt.user_id); } catch {}
    }
    throw e;
  }

  // 4. Update receipt row
  const { error: updateError } = await db
    .from("receipts")
    .update({
      type,
      total_amount: totalAmount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", receipt_id);

  if (updateError) {
    // Rollback: re-apply old stock
    for (const item of oldItems) {
      try { await applyStockEffect(db, oldType, item, shopId, userId || oldReceipt.user_id); } catch {}
    }
    throw new Error(`Failed to update receipt: ${updateError.message}`);
  }

  // 5. Replace receipt_items
  await db.from("receipt_items").delete().eq("receipt_id", receipt_id);

  const itemsToInsert = items.map((item) => ({
    receipt_id,
    item_name: item.itemName,
    qty: item.qty,
    price: item.price,
    total: item.total,
    reason: item.reason || null,
  }));

  const { error: newItemsError } = await db
    .from("receipt_items")
    .insert(itemsToInsert);

  if (newItemsError) {
    // Restore old items + old stock + old type
    await db.from("receipt_items").insert(
      oldReceipt.receipt_items.map((ri: any) => ({
        receipt_id,
        item_name: ri.item_name,
        qty: ri.qty,
        price: ri.price,
        total: ri.total,
        reason: ri.reason,
      })),
    );
    await db.from("receipts").update({ type: oldType, total_amount: oldReceipt.total_amount }).eq("id", receipt_id);
    for (const item of oldItems) {
      try { await applyStockEffect(db, oldType, item, shopId, userId || oldReceipt.user_id); } catch {}
    }
    throw new Error(`Failed to insert new items: ${newItemsError.message}`);
  }

  // 6. Apply new stock effects (snapshot for rollback)
  const effectiveUserId = userId || oldReceipt.user_id;
  const applied: ReceiptItem[] = [];
  try {
    for (const item of items) {
      await applyStockEffect(db, type!, item, shopId, effectiveUserId);
      applied.push(item);
    }
  } catch (e) {
    // Rollback applied new effects, restore items, restore old type, re-apply old effects
    for (const item of applied) {
      try { await reverseStockEffect(db, type!, item, shopId); } catch {}
    }
    await db.from("receipt_items").delete().eq("receipt_id", receipt_id);
    await db.from("receipt_items").insert(
      oldReceipt.receipt_items.map((ri: any) => ({
        receipt_id,
        item_name: ri.item_name,
        qty: ri.qty,
        price: ri.price,
        total: ri.total,
        reason: ri.reason,
      })),
    );
    await db.from("receipts").update({ type: oldType, total_amount: oldReceipt.total_amount }).eq("id", receipt_id);
    for (const item of oldItems) {
      try { await applyStockEffect(db, oldType, item, shopId, effectiveUserId); } catch {}
    }
    throw e;
  }

  return jsonResponse({ success: true });
}

async function handleDelete(db: any, body: RequestBody, userShopId: string | null) {
  const { receipt_id } = body;
  if (!receipt_id) return jsonResponse({ error: "receipt_id is required" }, 400);
  if (!userShopId) return jsonResponse({ error: "shop_id is required" }, 400);

  // 1. Fetch receipt + items
  const { data: receipt, error: fetchError } = await db
    .from("receipts")
    .select("*, receipt_items(*)")
    .eq("id", receipt_id)
    .single();

  if (fetchError || !receipt) {
    return jsonResponse({ error: "Receipt not found" }, 404);
  }

  // Issue #3: Authorization check
  const shopId = receipt.shop_id;
  if (!shopId) return jsonResponse({ error: "Receipt has no shop_id" }, 400);
  if (shopId !== userShopId) {
    return jsonResponse({ error: "Unauthorized: receipt does not belong to your shop" }, 403);
  }

  const oldItems: ReceiptItem[] = receipt.receipt_items.map((ri: any) => ({
    itemName: ri.item_name,
    qty: Number(ri.qty),
    price: Number(ri.price),
    total: Number(ri.total),
  }));

  // 2. Reverse stock effects
  for (const item of oldItems) {
    await reverseStockEffect(db, receipt.type, item, shopId);
  }

  // 3. Delete receipt items then receipt
  await db.from("receipt_items").delete().eq("receipt_id", receipt_id);
  const { error: deleteError } = await db
    .from("receipts")
    .delete()
    .eq("id", receipt_id);

  if (deleteError) throw new Error(`Failed to delete receipt: ${deleteError.message}`);

  return jsonResponse({ success: true });
}

async function handlePayDue(db: any, body: RequestBody, shopId: string | null) {
  const { receipt_id, amount, payment_method, note } = body;

  if (!receipt_id) return jsonResponse({ error: "receipt_id is required" }, 400);
  if (!shopId) return jsonResponse({ error: "shop_id is required" }, 400);
  if (!amount || amount <= 0) return jsonResponse({ error: "Amount must be greater than 0" }, 400);

  const validMethods = ["cash", "bank", "other"];
  const method = payment_method && validMethods.includes(payment_method) ? payment_method : "cash";

  // Fetch receipt
  const { data: receipt, error: fetchError } = await db
    .from("receipts")
    .select("id, due_amount, paid_amount, total_amount, customer_id, supplier_id, type, shop_id")
    .eq("id", receipt_id)
    .single();

  if (fetchError || !receipt) return jsonResponse({ error: "Receipt not found" }, 404);

  // Authorization check
  if (receipt.shop_id !== shopId) {
    return jsonResponse({ error: "Unauthorized: receipt does not belong to your shop" }, 403);
  }

  const currentDue = Number(receipt.due_amount);
  if (amount > currentDue) {
    return jsonResponse({ error: `Payment amount (${amount}) exceeds due amount (${currentDue})` }, 400);
  }

  const paymentType = receipt.type === "purchase" || receipt.type === "increase" ? "out" : "in";

  // Insert payment record
  const { error: payError } = await db.from("payments").insert({
    receipt_id,
    customer_id: receipt.customer_id || null,
    supplier_id: receipt.supplier_id || null,
    amount,
    payment_type: paymentType,
    payment_method: method,
    note: note || null,
    shop_id: shopId,
  });

  if (payError) throw new Error(`Failed to record payment: ${payError.message}`);

  // Update receipt
  const newPaid = Number(receipt.paid_amount) + amount;
  const newDue = currentDue - amount;

  const { error: updateError } = await db
    .from("receipts")
    .update({
      paid_amount: newPaid,
      due_amount: newDue,
      updated_at: new Date().toISOString(),
    })
    .eq("id", receipt_id);

  if (updateError) throw new Error(`Failed to update receipt: ${updateError.message}`);

  return jsonResponse({
    success: true,
    paid_amount: newPaid,
    due_amount: newDue,
  });
}

// Rename item with shop scoping, duplicate check, and audit trail
async function handleRenameItem(db: any, body: RequestBody, shopId: string | null, userId: string) {
  const { old_name, new_name, new_stock } = body;

  if (!shopId) return jsonResponse({ error: "shop_id is required" }, 400);
  if (!old_name?.trim()) return jsonResponse({ error: "old_name is required" }, 400);
  if (!new_name?.trim()) return jsonResponse({ error: "new_name is required" }, 400);

  const trimmedNewName = new_name.trim();
  const trimmedOldName = old_name.trim();

  // Find the product with current stock info
  const { data: product, error: findError } = await db
    .from("products")
    .select("id, current_stock, avg_cost")
    .eq("name", trimmedOldName)
    .eq("shop_id", shopId)
    .maybeSingle();

  if (findError || !product) return jsonResponse({ error: "Product not found" }, 404);

  // Duplicate name check
  if (trimmedOldName !== trimmedNewName) {
    const { data: existing } = await db
      .from("products")
      .select("id")
      .eq("name", trimmedNewName)
      .eq("shop_id", shopId)
      .maybeSingle();
    if (existing) return jsonResponse({ error: `Product "${trimmedNewName}" already exists` }, 400);
  }

  // Update product name and optionally stock
  const updateData: any = {
    name: trimmedNewName,
    updated_at: new Date().toISOString(),
  };
  if (new_stock !== undefined && new_stock !== null) {
    updateData.current_stock = new_stock;
  }

  const { error: updateError } = await db
    .from("products")
    .update(updateData)
    .eq("id", product.id);

  if (updateError) throw new Error(`Failed to update product: ${updateError.message}`);

  // Scope receipt_items rename by shop — get shop receipt IDs first
  const { data: shopReceipts } = await db
    .from("receipts")
    .select("id")
    .eq("shop_id", shopId);
  const receiptIds = (shopReceipts || []).map((r: any) => r.id);

  if (receiptIds.length > 0 && trimmedOldName !== trimmedNewName) {
    await db
      .from("receipt_items")
      .update({ item_name: trimmedNewName })
      .eq("item_name", trimmedOldName)
      .in("receipt_id", receiptIds);
  }

  // Audit trail: if stock was changed, create an adjustment receipt
  if (new_stock !== undefined && new_stock !== null && new_stock !== product.current_stock) {
    const diff = new_stock - product.current_stock;
    const adjustType = diff > 0 ? "increase" : "reduce";
    const now = new Date();
    const date = now.toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
    const time = now.toLocaleTimeString("en-US", { timeZone: "Asia/Colombo", hour12: true });
    const absQty = Math.abs(diff);

    const { data: adjReceipt } = await db
      .from("receipts")
      .insert({
        type: adjustType,
        total_amount: absQty * product.avg_cost,
        date,
        time,
        user_id: userId,
        shop_id: shopId,
        paid_amount: 0,
        due_amount: 0,
        note: "Manual stock adjustment via inventory edit",
      })
      .select()
      .single();

    if (adjReceipt) {
      await db.from("receipt_items").insert({
        receipt_id: adjReceipt.id,
        item_name: trimmedNewName,
        qty: absQty,
        price: product.avg_cost,
        total: absQty * product.avg_cost,
        reason: "Manual adjustment",
      });
    }
  }

  return jsonResponse({ success: true });
}

// Delete item with shop scoping and orphan receipt cleanup
async function handleDeleteItem(db: any, body: RequestBody, shopId: string | null) {
  const { item_name } = body;

  if (!shopId) return jsonResponse({ error: "shop_id is required" }, 400);
  if (!item_name?.trim()) return jsonResponse({ error: "item_name is required" }, 400);

  // Get shop receipt IDs to scope the delete
  const { data: shopReceipts } = await db
    .from("receipts")
    .select("id")
    .eq("shop_id", shopId);
  const receiptIds = (shopReceipts || []).map((r: any) => r.id);

  // Delete receipt items only within this shop's receipts
  if (receiptIds.length > 0) {
    const { error: itemsError } = await db
      .from("receipt_items")
      .delete()
      .eq("item_name", item_name)
      .in("receipt_id", receiptIds);

    if (itemsError) throw new Error(`Failed to delete receipt items: ${itemsError.message}`);

    // Clean up orphan receipts (receipts that now have zero items)
    for (const receiptId of receiptIds) {
      const { count } = await db
        .from("receipt_items")
        .select("id", { count: "exact", head: true })
        .eq("receipt_id", receiptId);

      if (count === 0) {
        await db.from("payments").delete().eq("receipt_id", receiptId);
        await db.from("receipts").delete().eq("id", receiptId);
      }
    }
  }

  // Delete the product
  const { error: productError } = await db
    .from("products")
    .delete()
    .eq("name", item_name)
    .eq("shop_id", shopId);

  if (productError) throw new Error(`Failed to delete product: ${productError.message}`);

  return jsonResponse({ success: true });
}
