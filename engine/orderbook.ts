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
            console.log("==================================");
            console.log("ask");
            this.orderbook.ask.forEach(price => {
                console.log(`${price}:{`)
                price.order.forEach(order => {
                    console.log(order)
                })
                console.log(`{`)
            })
        // console.log("==================================");
        //     console.log("ask:")
        //     this.orderbook.ask.forEach(price => {
        //         price.order.forEach(order => {
        //             console.log(order)
        //         })
        //     })

        }, 5000);
    }

    addOrder(userId: number, type: "ask" | "bids", price: number, qty: number) : (Fill | OrderBookUpdate)[]  {

        const fills : (Fill | OrderBookUpdate)[] = [];

        if (type == 'ask') {
            console.log("Inside seller ask");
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
            console.log(OriginalQuentityLeft === qty ? "No bid match": "bid match" )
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

        if (type == 'bids') {
            console.log("Inside buyer bids");

            const SellerPrices = [...this.orderbook.ask.keys()].sort((a, b) => Number(a) - Number(b));
            
            let OriginalQuantityLeft = qty;
            for (let i = 0; i < SellerPrices.length; i++) {
                const OrderPrice = SellerPrices[i]!;
                if(OrderPrice > price) break;
                let IndividualSellerOrder = this.orderbook.ask.get(OrderPrice)
                //todo: check after fills.push in if block both the loops breake or only indside one
                for (let j = 0; j < IndividualSellerOrder?.order.length!; j++) {
                    const order = IndividualSellerOrder?.order[j]!;
                    console.log(order);
                    const leftquantity = order?.qty! - order?.filedQty!
                    if (leftquantity >= OriginalQuantityLeft) {
                        IndividualSellerOrder!.order[j]!.filedQty += OriginalQuantityLeft;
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
                        IndividualSellerOrder!.order = IndividualSellerOrder!.order.filter( x => x.orderId !== order.orderId)!;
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