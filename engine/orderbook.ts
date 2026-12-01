interface Fill {
    type: 'fill',
    buyer: number,
    seller : number,
    price: number,
    qty: number
}

interface OrderBookUpdate {
    type : 'orderbookupdate',
    userId: number,
    price: number,
    qty: number
}

export class OrderBook {
    private symbol: string;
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
        this.orderbook = {
            ask: new Map(),
            bids: new Map()
        }
        setInterval(() => {
            console.log(this.orderbook)
        }, 2000);
    }

    addOrder(userId: number, type: "ask" | "bid", price: number, qty: number) : (Fill | OrderBookUpdate)[]  {
        console.log("inside the addOrder", userId, type, price, qty)
        const fills : (Fill | OrderBookUpdate)[] = [];
        if (type == 'ask') {
            const bidOrders = [...this.orderbook.bids.keys()].sort((a, b) => Number(b) - Number(a));

            let OriginalQuentityLeft = qty;
            for (let i = 0; i < bidOrders.length; i++) {
                const orderPrice = Number(bidOrders[i]);
                if (orderPrice >= price) {
                    let IndividualSellerOrders = this.orderbook.bids.get(orderPrice)?.order!;
                    for (let j = 0; j < IndividualSellerOrders.length; j++) {
                        const SellerOrder = IndividualSellerOrders[j]!;
                        const leftquantity = SellerOrder.qty - SellerOrder.filedQty
                        if (leftquantity >= OriginalQuentityLeft) {
                            IndividualSellerOrders[j]!.filedQty += OriginalQuentityLeft;
                            // this.orderbook.bids.get(orderPrice)
                            fills.push({
                                type: 'fill',
                                buyer: SellerOrder.userId,
                                seller: userId,
                                price: orderPrice,
                                qty: OriginalQuentityLeft
                            })
                            OriginalQuentityLeft = 0;
                            break;
                        } else {
                            fills.push({
                                type: 'fill',
                                seller: SellerOrder.userId,
                                buyer: userId,
                                price: orderPrice,
                                qty: leftquantity
                            })
                            OriginalQuentityLeft -= leftquantity
                            IndividualSellerOrders = IndividualSellerOrders.filter(order => order.orderId !== SellerOrder.orderId)
                        }
                    }
                    if (OriginalQuentityLeft == 0) {
                        break;
                    }

                }
            }

            if (OriginalQuentityLeft) {
                if (!this.orderbook.ask.has(price)) {
                    this.orderbook.ask.set(price, { order: [] })
                }

                this.orderbook.ask.get(price)?.order.push({
                    userId: userId,
                    qty: qty,
                    filedQty: (qty - OriginalQuentityLeft),
                    orderId: (Math.floor(Math.random() * 1000))
                })

                fills.push({
                    type: 'orderbookupdate',
                    userId,
                    price: price,
                    qty: OriginalQuentityLeft
                })
            }
        }

        if (type == 'bid') {
            const askOrders = [...this.orderbook.ask.keys()].sort((a, b) => Number(a) - Number(b));

            let OriginalQuantityLeft = qty;
            for (let i = 0; i < askOrders.length; i++) {
                const askPrice = askOrders[i];
                let IndividualAskOrder = this.orderbook.ask.get(askPrice!)
                for (let j = 0; j < IndividualAskOrder?.order.length!; j++) {
                    const order = IndividualAskOrder?.order[j]!;
                    const leftquantity = order?.qty! - order?.filedQty!
                    if (leftquantity >= OriginalQuantityLeft) {
                        IndividualAskOrder!.order[j]!.filedQty += OriginalQuantityLeft;
                        fills.push({
                            type: 'fill',
                            seller: order.userId,
                            buyer: userId,
                            price: price,
                            qty: OriginalQuantityLeft
                        })
                        OriginalQuantityLeft = 0;
                        break;
                    }else{
                        fills.push({
                            type: 'fill',
                            seller: order.userId,
                            buyer: userId,
                            price: price,
                            qty: leftquantity
                        })
                        OriginalQuantityLeft -= leftquantity;
                        IndividualAskOrder!.order = IndividualAskOrder!.order.filter( x => x.orderId !== order.orderId)!;
                    }

                    if(OriginalQuantityLeft = 0){
                        break
                    }
                }
            }

            if(OriginalQuantityLeft){
                if(!this.orderbook.bids.has(price)){
                    this.orderbook.bids.set(price, { order:[] });
                }

                this.orderbook.bids.get(price)?.order.push({
                    userId,
                    qty,
                    filedQty: qty - OriginalQuantityLeft,
                    orderId: Math.floor(Math.random() * 1000)
                })
                
                fills.push({
                    type: 'orderbookupdate',
                    userId,
                    price,
                    qty
                })
            }
        }
        
        return fills;
    }
}