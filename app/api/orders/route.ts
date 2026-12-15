import {
  listOrders,
  submitOrder,
} from "@/modules/store/handlers/order-server.handlers";
export const POST = submitOrder;
export const GET = listOrders("own");
