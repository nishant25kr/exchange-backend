interface Fill {
    type: 'fill',
    buyer: number,
    seller: number,
    price: number,
    qty: number
}

interface OrderBookUpdate {
    type: 'orderbookupdate',
    userId: number,
    price: number,
    qty: number,
    orderId: number
}

interface ReturnType{
    orderId: number,
    fills: (Fill | OrderBookUpdate)[]
}

interface Order {
  userId: number;
  qty: number;
  filedQty: number; 
  orderId: number;
}

type OrderResponse =
  | { type: string; message: string; order: Order; symbol: string }
  | { type: string; message: string }
  | undefined

export class OrderBook {
    private symbol: string;
    private nextOrderId: number;
    private orderbook: {
        ask: Map<number, {
            order: { userId: number, qty: number, filedQty: number, orderId: number }[]
        }>,
        bids: Map<number, {
            order: { userId: number, qty: number, filedQty: number, orderId: number }[]
        }>
    }

    constructor(symbol: string) {
        this.symbol = symbol;
        this.nextOrderId = 1;
        this.orderbook = {
            ask: new Map(),
            bids: new Map()
        }

        setInterval(() => {
            console.log("=".repeat(Math.floor(Math.random() * 10)))
            console.dir(this.orderbook, { depth: null, colors: true });
        }, 3000);

    }

    addOrder(userId: number, type: "ask" | "bid", price: number, qty: number,orderId: number): ReturnType {
        console.log("inside add order")
        const fills: (Fill | OrderBookUpdate)[] = [];

        if (type == 'ask') {
            const bidOrders = [...this.orderbook.bids.keys()].sort((a, b) => Number(b) - Number(a));
            let remainingQuantity = qty;

            for (let i = 0; i < bidOrders.length; i++) {
                const orderPrice = Number(bidOrders[i]);
                if (orderPrice < price) break;

                const restingOrders = this.orderbook.bids.get(orderPrice)?.order!;
                let j = 0;
                while (j < restingOrders.length) {
                    const restingOrder = restingOrders[j]!;
                    const restingQuantity = restingOrder.qty - restingOrder.filedQty;

                    if (remainingQuantity <= restingQuantity) {
                        restingOrder.filedQty += remainingQuantity;
                        fills.push({
                            type: 'fill',
                            buyer: restingOrder.userId,
                            seller: userId,
                            price: orderPrice,
                            qty: remainingQuantity
                        });
                        remainingQuantity = 0;
                        if (restingOrder.filedQty === restingOrder.qty) {
                            restingOrders.splice(j, 1);
                        }
                        break;
                    }

                    fills.push({
                        type: 'fill',
                        buyer: restingOrder.userId,
                        seller: userId,
                        price: orderPrice,
                        qty: restingQuantity
                    });
                    remainingQuantity -= restingQuantity;
                    restingOrders.splice(j, 1);
                }

                if (restingOrders.length === 0) {
                    this.orderbook.bids.delete(orderPrice);
                }
                if (remainingQuantity === 0) break;
            }

            if (remainingQuantity > 0) {
                if (!this.orderbook.ask.has(price)) {
                    this.orderbook.ask.set(price, { order: [] })
                }
                // const orderId = this.nextOrderId++
                this.orderbook.ask.get(price)?.order.push({
                    userId: userId,
                    qty: qty,
                    filedQty: qty - remainingQuantity,
                    orderId: orderId
                })

                fills.push({
                    type: 'orderbookupdate',
                    userId,
                    price: price,
                    qty: remainingQuantity,
                    orderId: orderId
                })
            }
        }

        if (type == 'bid') {
            const SellerPrices = [...this.orderbook.ask.keys()].sort((a, b) => Number(a) - Number(b));
            let remainingQuantity = qty;

            for (let i = 0; i < SellerPrices.length; i++) {
                const OrderPrice = SellerPrices[i]!;
                if (OrderPrice > price) break;

                const restingOrders = this.orderbook.ask.get(OrderPrice)?.order!;
                let j = 0;
                while (j < restingOrders.length) {
                    const restingOrder = restingOrders[j]!;
                    const restingQuantity = restingOrder.qty - restingOrder.filedQty;

                    if (remainingQuantity <= restingQuantity) {
                        restingOrder.filedQty += remainingQuantity;
                        fills.push({
                            type: 'fill',
                            seller: restingOrder.userId,
                            buyer: userId,
                            price: OrderPrice,
                            qty: remainingQuantity
                        });
                        remainingQuantity = 0;
                        if (restingOrder.filedQty === restingOrder.qty) {
                            restingOrders.splice(j, 1);
                        }
                        break;
                    }

                    fills.push({
                        type: 'fill',
                        seller: restingOrder.userId,
                        buyer: userId,
                        price: OrderPrice,
                        qty: restingQuantity
                    });
                    remainingQuantity -= restingQuantity;
                    restingOrders.splice(j, 1);
                }

                if (restingOrders.length === 0) {
                    this.orderbook.ask.delete(OrderPrice);
                }
                if (remainingQuantity === 0) break;
            }

            if (remainingQuantity > 0) {
                if (!this.orderbook.bids.has(price)) {
                    this.orderbook.bids.set(price, { order: [] });
                }
                // const orderId = this.nextOrderId++
                this.orderbook.bids.get(price)?.order.push({
                    userId,
                    qty,
                    filedQty: qty - remainingQuantity,
                    orderId: orderId
                })

                fills.push({
                    type: 'orderbookupdate',
                    userId,
                    price,
                    qty: remainingQuantity,
                    orderId: orderId

                })
            }
        }

        return {orderId: orderId, fills};
    }

    cancelOrder(userId: number, type: "ask" | "bid", price: number, orderId: number): OrderResponse {
        console.log(userId, type, price, orderId)
        let result;

        if (type == "ask") {
            const existOrder = this.orderbook.ask.get(price)?.order.find(o => o.orderId === orderId)
            if (!existOrder) {
                return result = { type: "Error", message: "orderId not found" }
            }

            const order = this.orderbook.ask.get(price)!.order.filter(o => o.orderId !== orderId)

            this.orderbook.ask.set(price, { order: order })

            return { 
                type: 'success',
                message: 'Order deleted successully',
                symbol: this.symbol,
                order: existOrder
            };

        }

        if (type == "bid") {
            const existOrder = this.orderbook.bids.get(price)?.order.find(o => o.orderId === orderId)
            if (!existOrder) {
                return result = { type: "Error", message: "orderId not found" }
            }

            const order = this.orderbook.bids.get(price)!.order.filter(o => o.orderId !== orderId)

            this.orderbook.bids.set(price, { order: order })

            return { 
                type: 'success',
                message: 'Order deleted successully',
                symbol: this.symbol,
                order: existOrder
            };

        }

    }
}