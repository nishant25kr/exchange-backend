import { createClient } from 'redis'
import { OrderBook } from './orderbook';

const client = createClient();

const sendClinet = createClient()
sendClinet.connect()

const USER_USD_BALANCES: Record<number, number> = {};
const STOCK_BALANCES: Record<number, Record<string, number>> = {};
const SOL_ORDERBOOK = new OrderBook('sol')

setInterval(() => {
    console.log("=".repeat(Math.floor(Math.random() * 10)))
    console.log("USD:", USER_USD_BALANCES)
    console.log("Stock:", STOCK_BALANCES)
}, 3000);

client.connect()
    .then(async () => {
        while (true) {
            const value = await client.brPop("engine-queue", 1000);
            if (!value) {
                continue;
            }
            const parsedData = JSON.parse(value.element)

            if (parsedData.type == "onramp") {

                const userId = parsedData.payload.userId;
                if (!USER_USD_BALANCES[userId]) {
                    USER_USD_BALANCES[userId] = 0;
                }
                USER_USD_BALANCES[userId] += parsedData.payload.amount

                await sendClinet.HSET(String(parsedData.payload.callbackId), { USD: USER_USD_BALANCES[userId] })
            }

            if (parsedData.type == "deposit") {
                const userId = parsedData.payload.userId;
                const ticker = parsedData.payload.ticker;
                const qty = parsedData.payload.qty
                const return_queue = parsedData.payload.return_queue

                if (!STOCK_BALANCES[userId]) {
                    STOCK_BALANCES[userId] = {}
                }

                if (!STOCK_BALANCES[userId][ticker]) {
                    (STOCK_BALANCES[userId]!)[ticker] = 0;
                }
                (STOCK_BALANCES[userId]!)[ticker] += qty;

                await sendClinet.HSET(String(parsedData.payload.callbackId), STOCK_BALANCES[userId])
            }

            if (parsedData.type == "get_balances") {
                console.log("inside")
                console.log(parsedData)
                const userId = parsedData.payload.userId
                let balance;
                if (!USER_USD_BALANCES[userId]) {
                    balance = 0
                } else {
                    balance = USER_USD_BALANCES[userId]
                }
                console.log(balance)
                await sendClinet.HSET(String(parsedData.payload.callbackId), { USD: balance })
            }

            if (parsedData.type == "create_order") {
                const userId = parsedData.payload.userId;
                const type = parsedData.payload.type;
                const price = parsedData.payload.price;
                const qty = parsedData.payload.qty;
                const ticker = "sol"

                if (type === 'ask') {
                    const availableQty = STOCK_BALANCES[userId]?.[ticker] ?? 0;
                    if (availableQty < qty) {
                        const response = {
                            type: 'Error',
                            message: "you have less Quantity"
                        }
                        await sendClinet.HSET(String(parsedData.payload.callbackId), response);
                        return
                    }
                }
                if (type === 'bids') {
                    const requiredAmount = price * qty
                    if (USER_USD_BALANCES[userId]! < requiredAmount) {
                        const response = {
                            type: 'Error',
                            message: "you have less USD"
                        }
                        await sendClinet.HSET(String(parsedData.payload.callbackId), response);
                        return
                    }
                }
                const orderId = Math.floor(Math.random() * 1000)
                
                const res = SOL_ORDERBOOK.addOrder(userId, type, price, qty,orderId);

                res.fills.forEach(fill => {

                    if (fill.type === 'orderbookupdate') {
                        
                        if (type == 'bids') {
                            const amoutToLock = fill.price * fill.qty
                            USER_USD_BALANCES[fill.userId]! -= amoutToLock
                        }

                        if (type == 'ask') {
                            STOCK_BALANCES[fill.userId]![ticker]! -= fill.qty
                        }

                    }

                    if (fill.type == 'fill') {

                        if (type == "bids") {

                            USER_USD_BALANCES[fill.seller]! += fill.qty * fill.price;
                            USER_USD_BALANCES[fill.buyer]! -= fill.qty * fill.price;

                            if (!STOCK_BALANCES[fill.buyer]) {
                                STOCK_BALANCES[fill.buyer] = {}
                            }

                            if (!STOCK_BALANCES[fill.buyer]![ticker]) {
                                (STOCK_BALANCES[fill.buyer]!)[ticker] = 0;
                            }
                            (STOCK_BALANCES[fill.buyer]!)[ticker]! += fill.qty;

                        }
                        if (type == 'ask') {

                            USER_USD_BALANCES[fill.seller]! += fill.qty * fill.price;

                            if (!STOCK_BALANCES[fill.buyer]) {
                                STOCK_BALANCES[fill.buyer] = {}
                            }

                            if (!STOCK_BALANCES[fill.buyer]![ticker]) {
                                (STOCK_BALANCES[fill.buyer]!)[ticker] = 0;
                            }
                            (STOCK_BALANCES[fill.buyer]!)[ticker]! += fill.qty;
                            (STOCK_BALANCES[fill.seller]!)[ticker]! -= fill.qty;

                        }
                    }

                })

                console.log("res", res)
                const result = JSON.stringify(res)

                try {
                    await sendClinet.HSET(String(parsedData.payload.callbackId), { result: result })
                } catch (error: any) {
                    console.log("error", error)

                }
            }

            if (parsedData.type == "cancel_order") {
                const type = parsedData.payload.type;
                const price = parsedData.payload.price;
                const orderId = parsedData.payload.orderId;
                const callbackId = parsedData.payload.callbackId

                const response = SOL_ORDERBOOK.cancleOrder(121, type, price, orderId)

                if(!response){
                    return;
                }

                const result = JSON.stringify(response)

                if(response?.type === "success"){
                    console.log("response", response.order.userId)
                    if(type == 'ask'){
                        STOCK_BALANCES[response.order.userId]![response.symbol]! += response.order.qty
                    }

                    if(type == 'bid'){
                        USER_USD_BALANCES[response.order.userId]! += response.order.qty * price;
                    }
                }
                    
                try {
                await sendClinet.HSET(String(callbackId), { response: result });
                } catch (error) {
                    console.log("error", error)
                }
            }
        }
    })