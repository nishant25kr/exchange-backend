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
    }

    addOrder(userId: number, type: "ask" | "bid", price: number, qty: number) {
        const fills = [];
        if (type == 'ask') {
            const bidOrders = [...this.orderbook.bids.keys()].sort((a, b) => Number(b) - Number(a));

            let OriginalQuentityLeft = qty;
            for (let i = 0; i < bidOrders.length; i++) {
                const orderPrice = Number(bidOrders[i]);
                if(price >= orderPrice){
                    let IndividualSellerOrders = this.orderbook.bids.get(orderPrice)?.order!;
                    for (let j = 0; j < IndividualSellerOrders.length; j++) {
                        const SellerOrder = IndividualSellerOrders[j]!;
                        const leftquantity = SellerOrder.qty - SellerOrder.filedQty
                        if(leftquantity >= OriginalQuentityLeft ){
                            IndividualSellerOrders[j]!.filedQty += OriginalQuentityLeft;
                            this.orderbook.bids.get(orderPrice)
                            fills.push({
                                type: 'fill',
                                seller: SellerOrder.userId,
                                buyer: userId,
                                price: orderPrice,
                                qty: OriginalQuentityLeft
                            })
                            OriginalQuentityLeft = 0;
                            break;
                        }else{
                            fills.push({
                                type: 'fill',
                                seller: SellerOrder.userId,
                                buyer: userId,
                                price: orderPrice,
                                qty: OriginalQuentityLeft - leftquantity
                            })
                            OriginalQuentityLeft -= leftquantity
                            IndividualSellerOrders = IndividualSellerOrders.filter(order => order.orderId == SellerOrder.orderId)
                        }
                    }
                    if(OriginalQuentityLeft == 0){
                        break;
                    }

                }
            }

            if(OriginalQuentityLeft){
                if(!this.orderbook.ask.has(price)){
                    this.orderbook.ask.set(price,{order:[]})
                }
                
                //todo: fix the type issue
                this.orderbook.ask.get(price)?.order.push(
                    userId,
                    qty,
                    (qty - OriginalQuentityLeft),
                    Math.floor(Math.random())*1000)
            }
        }
    }
}