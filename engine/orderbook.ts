export class OrderBook {
    private symbol: string;
    private orderbook: {
        ask: Map<number, {
            orders: { userId: number, qty: number, filedQty: number, orderId: number }[]
        }>,
        bids: Map<number, {
            orders: { userId: number, qty: number, filedQty: number, orderId: number }[]
        }>
    }
    constructor(symbol: string) {
        this.symbol = symbol;
        this.orderbook = {
            ask: new Map(),
            bids: new Map()
        }
    }

    addOrder( userId: number, type : "ask" | "bid", price: number, qty: number){
        if(type == 'ask'){
           const bidOrders = this.orderbook.bids.get() 
        }
    }
}