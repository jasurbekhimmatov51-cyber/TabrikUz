import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase-server";
import { paymeAuthorizationMatches, paymeConfig } from "@/lib/payme";

export const runtime = "nodejs";

type RpcId = string | number | null;
type Params = Record<string, unknown>;
type PaymeRequest = { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown };
type PaymeOrder = { id: string; user_id: string | null; amount: number; status: string };
type PaymeTransaction = {
  id: string;
  order_id: string;
  payme_time: number;
  amount: number;
  create_time: number;
  perform_time: number;
  cancel_time: number;
  state: number;
  reason: number | null;
};

const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const numericId = (value: unknown): value is string | number =>
  typeof value === "string" || (typeof value === "number" && Number.isSafeInteger(value));

function response(id: RpcId, result: unknown) {
  return NextResponse.json({ jsonrpc: "2.0", id, result });
}

function errorResponse(id: RpcId, code: number, data?: string) {
  const messages: Record<number, { ru: string; uz: string; en: string }> = {
    [-32700]: { ru: "Ошибка разбора запроса", uz: "So‘rovni o‘qib bo‘lmadi", en: "Invalid JSON" },
    [-32600]: { ru: "Неверный запрос", uz: "Noto‘g‘ri so‘rov", en: "Invalid request" },
    [-32601]: { ru: "Метод не найден", uz: "Metod topilmadi", en: "Method not found" },
    [-32400]: { ru: "Внутренняя ошибка", uz: "Ichki xatolik", en: "Internal error" },
    [-32504]: { ru: "Недостаточно прав", uz: "Ruxsat berilmadi", en: "Unauthorized" },
    [-31001]: { ru: "Неверная сумма", uz: "To‘lov summasi noto‘g‘ri", en: "Invalid amount" },
    [-31003]: { ru: "Транзакция не найдена", uz: "Tranzaksiya topilmadi", en: "Transaction not found" },
    [-31008]: { ru: "Невозможно выполнить операцию", uz: "Operatsiyani bajarib bo‘lmadi", en: "Invalid transaction state" },
    [-31050]: { ru: "Заказ не найден", uz: "Buyurtma topilmadi", en: "Order not found" },
    [-31099]: { ru: "Транзакция уже создана", uz: "Tranzaksiya avval yaratilgan", en: "Transaction already exists" },
  };
  const message = messages[code] ?? messages[-32400];
  return NextResponse.json({ jsonrpc: "2.0", id, error: { code, message, ...(data ? { data } : {}) } });
}

function asObject(value: unknown): Params | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Params : null;
}

function validInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function accountOrderId(params: Params) {
  const account = asObject(params.account);
  const id = account?.order_id;
  return typeof id === "string" && uuidPattern.test(id) ? id : null;
}

async function getOrder(service: NonNullable<ReturnType<typeof createServiceClient>>, orderId: string) {
  const { data, error } = await service
    .from("payme_orders")
    .select("id,user_id,amount,status")
    .eq("id", orderId)
    .maybeSingle();
  if (error) throw error;
  return data as PaymeOrder | null;
}

async function getTransaction(service: NonNullable<ReturnType<typeof createServiceClient>>, transactionId: string) {
  const { data, error } = await service
    .from("payme_transactions")
    .select("id,order_id,payme_time,amount,create_time,perform_time,cancel_time,state,reason")
    .eq("id", transactionId)
    .maybeSingle();
  if (error) throw error;
  return data as PaymeTransaction | null;
}

function transactionResult(transaction: PaymeTransaction) {
  return {
    transaction: transaction.id,
    create_time: transaction.create_time,
    perform_time: transaction.perform_time,
    cancel_time: transaction.cancel_time,
    state: transaction.state,
    reason: transaction.reason,
  };
}

async function handleMethod(
  service: NonNullable<ReturnType<typeof createServiceClient>>,
  method: string,
  params: Params,
  id: RpcId,
) {
  if (method === "CheckPerformTransaction") {
    const orderId = accountOrderId(params);
    if (!orderId) return errorResponse(id, -31050, "account.order_id");
    if (!validInteger(params.amount)) return errorResponse(id, -31001, "amount");
    const order = await getOrder(service, orderId);
    if (!order) return errorResponse(id, -31050, "account.order_id");
    if (params.amount !== order.amount) return errorResponse(id, -31001, "amount");
    if (order.status !== "pending" || !order.user_id) return errorResponse(id, -31008, "account.order_id");
    return response(id, { allow: true });
  }

  if (method === "CreateTransaction") {
    const orderId = accountOrderId(params);
    if (!orderId) return errorResponse(id, -31050, "account.order_id");
    if (typeof params.id !== "string" || params.id.length < 1 || params.id.length > 64 || !validInteger(params.time) || !validInteger(params.amount) || params.amount < 1) {
      return errorResponse(id, -32600);
    }
    const order = await getOrder(service, orderId);
    if (!order) return errorResponse(id, -31050, "account.order_id");
    if (params.amount !== order.amount) return errorResponse(id, -31001, "amount");
    if (order.status !== "pending" || !order.user_id) return errorResponse(id, -31008, "account.order_id");

    const existingById = await getTransaction(service, params.id);
    if (existingById) {
      if (existingById.order_id !== order.id || existingById.amount !== params.amount) return errorResponse(id, -31099, "id");
      return response(id, { create_time: existingById.create_time, transaction: existingById.id, state: existingById.state });
    }

    const { data: existingByOrder, error: lookupError } = await service
      .from("payme_transactions")
      .select("id,order_id,amount,create_time,state")
      .eq("order_id", order.id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (existingByOrder) {
      const existing = existingByOrder as Pick<PaymeTransaction, "id" | "order_id" | "amount" | "create_time" | "state">;
      if (existing.id !== params.id || existing.amount !== params.amount) return errorResponse(id, -31099, "id");
      return response(id, { create_time: existing.create_time, transaction: existing.id, state: existing.state });
    }

    const createTime = Date.now();
    const { error: insertError } = await service.from("payme_transactions").insert({
      id: params.id,
      order_id: order.id,
      payme_time: params.time,
      amount: params.amount,
      create_time: createTime,
      state: 1,
    });
    if (insertError) {
      const raced = await getTransaction(service, params.id);
      if (raced?.order_id === order.id && raced.amount === params.amount && raced.state === 1) {
        return response(id, { create_time: raced.create_time, transaction: raced.id, state: raced.state });
      }
      if (insertError.code === "23505") return errorResponse(id, -31099, "id");
      throw insertError;
    }
    return response(id, { create_time: createTime, transaction: params.id, state: 1 });
  }

  if (method === "PerformTransaction") {
    if (typeof params.id !== "string" || params.id.length > 64) return errorResponse(id, -32600);
    const transaction = await getTransaction(service, params.id);
    if (!transaction) return errorResponse(id, -31003, "id");
    if (transaction.state === 2) return response(id, transactionResult(transaction));
    if (transaction.state !== 1) return errorResponse(id, -31008, "id");
    const { data, error } = await service.rpc("complete_payme_transaction", {
      p_transaction_id: transaction.id,
      p_perform_time: Date.now(),
    });
    if (error) throw error;
    const result = asObject(data);
    if (result?.status === "ok") {
      return response(id, {
        transaction: result.transaction,
        perform_time: result.perform_time,
        state: result.state,
      });
    }
    return errorResponse(id, result?.status === "not_found" ? -31003 : -31008, "id");
  }

  if (method === "CancelTransaction") {
    if (typeof params.id !== "string" || params.id.length > 64) return errorResponse(id, -32600);
    if (params.reason !== null && params.reason !== undefined && (!Number.isInteger(params.reason) || (params.reason as number) < 1 || (params.reason as number) > 10)) {
      return errorResponse(id, -32600, "reason");
    }
    const transaction = await getTransaction(service, params.id);
    if (!transaction) return errorResponse(id, -31003, "id");
    if (transaction.state === -1 || transaction.state === -2) return response(id, transactionResult(transaction));
    const { data, error } = await service.rpc("cancel_payme_transaction", {
      p_transaction_id: transaction.id,
      p_cancel_time: Date.now(),
      p_reason: params.reason ?? null,
    });
    if (error) throw error;
    const result = asObject(data);
    if (result?.status === "ok") {
      return response(id, {
        transaction: result.transaction,
        cancel_time: result.cancel_time,
        state: result.state,
      });
    }
    return errorResponse(id, result?.status === "not_found" ? -31003 : -31008, "id");
  }

  if (method === "CheckTransaction") {
    if (typeof params.id !== "string" || params.id.length > 64) return errorResponse(id, -32600);
    const transaction = await getTransaction(service, params.id);
    return transaction ? response(id, transactionResult(transaction)) : errorResponse(id, -31003, "id");
  }

  if (method === "GetStatement") {
    if (!validInteger(params.from) || !validInteger(params.to) || params.from > params.to) return errorResponse(id, -32600);
    const { data, error } = await service
      .from("payme_transactions")
      .select("id,order_id,payme_time,amount,create_time,perform_time,cancel_time,state,reason")
      .gte("payme_time", params.from)
      .lte("payme_time", params.to)
      .order("payme_time", { ascending: true })
      .limit(1000);
    if (error) throw error;
    const transactions = (data ?? []) as PaymeTransaction[];
    const orderIds = [...new Set(transactions.map((item) => item.order_id))];
    const { data: orders, error: ordersError } = orderIds.length
      ? await service.from("payme_orders").select("id").in("id", orderIds)
      : { data: [], error: null };
    if (ordersError) throw ordersError;
    const orderSet = new Set((orders ?? []).map((order) => order.id));
    return response(id, {
      transactions: transactions.filter((item) => orderSet.has(item.order_id)).map((item) => ({
        id: item.id,
        time: item.payme_time,
        amount: item.amount,
        account: { order_id: item.order_id },
        create_time: item.create_time,
        perform_time: item.perform_time,
        cancel_time: item.cancel_time,
        transaction: item.id,
        state: item.state,
        reason: item.reason,
      })),
    });
  }

  return errorResponse(id, -32601, "method");
}

export async function POST(request: Request) {
  let requestId: RpcId = null;
  try {
    const config = paymeConfig();
    if (!config) return errorResponse(null, -32400);
    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > 64_000) return errorResponse(null, -32600);
    const raw = await request.text();
    if (raw.length > 64_000) return errorResponse(null, -32600);
    let parsed: PaymeRequest;
    try {
      parsed = JSON.parse(raw) as PaymeRequest;
    } catch {
      return errorResponse(null, -32700);
    }

    if (parsed.id !== undefined && parsed.id !== null && numericId(parsed.id)) requestId = parsed.id;
    if (!paymeAuthorizationMatches(request.headers.get("authorization"), config.secretKey)) {
      return errorResponse(requestId, -32504);
    }
    const params = asObject(parsed.params);
    if (parsed.jsonrpc !== "2.0" || typeof parsed.method !== "string" || !params || (parsed.id !== undefined && parsed.id !== null && !numericId(parsed.id))) {
      return errorResponse(requestId, -32600);
    }
    const service = createServiceClient();
    if (!service) return errorResponse(requestId, -32400);
    return await handleMethod(service, parsed.method, params, requestId);
  } catch (cause) {
    const safeCode = cause && typeof cause === "object" && "code" in cause ? String(cause.code) : "unexpected";
    console.error("Payme Merchant API request failed", safeCode);
    return errorResponse(requestId, -32400);
  }
}
