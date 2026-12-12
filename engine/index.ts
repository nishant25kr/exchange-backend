import { createClient } from 'redis'
import { OrderBook } from './orderbook';
import { CancelOrderSchema, CreateOrderSchema, DepositeSchema, GetBalanceSchema, OnRampSchema, TypeSchema } from './types';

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
            
            const data = JSON.parse(value.element).type
            console.log("data",data)
            const recievedType = TypeSchema.safeParse(data)
            if(!recievedType.success){
                console.log("not success")
                throw Error("Invalid Type")
            }

            if (data == "onramp") {
                console.log("inside onramp",JSON.parse(value.element).payload)
                const parsedData = OnRampSchema.safeParse(JSON.parse(value.element).payload)
                
                if(!parsedData.success){
                    // await sendClinet.HSET(String(parsedData.data!.callbackId), { USD: USER_USD_BALANCES[userId] })    
                    console.log("error validation failed")
                    return
                }
                console.log('parsedData',parsedData.data)
                const userId = parsedData.data.userId;
                const amount = parsedData.data.amount;
                const callbackId = parsedData.data.callbackId;

                if (!USER_USD_BALANCES[userId]) {
                    USER_USD_BALANCES[userId] = 0;
                }

                USER_USD_BALANCES[userId] += amount
                const response = { 
                    usd: USER_USD_BALANCES[userId] 
                }

                await sendClinet.HSET(callbackId, response)
            }

            if (data == "deposit") {

                const parsedData = DepositeSchema.safeParse(JSON.parse(value.element).payload)

                if(!parsedData.success){
                    throw Error("Validation failed")
                }

                const userId = parsedData.data.userId;
                const ticker = parsedData.data.ticker;
                const qty = parsedData.data.qty
                const callbackId = parsedData.data.callbackId

                if (!STOCK_BALANCES[userId]) {
                    STOCK_BALANCES[userId] = {}
                }

                if (!STOCK_BALANCES[userId][ticker]) {
                    (STOCK_BALANCES[userId]!)[ticker] = 0;
                }

                (STOCK_BALANCES[userId]!)[ticker] += qty;

                const response = {
                    "stock" : (STOCK_BALANCES[userId]!)[ticker]
                }

                await sendClinet.HSET(callbackId,response)
            }

            if (data == "get_balances") {
                
                const parsedData = GetBalanceSchema.safeParse(JSON.parse(value.element).payload)
                
                if(!parsedData.success){
                    throw Error("Validation failed")
                }
                const userId = parsedData.data.userId
                const callbackId = parsedData.data.callbackId

                let balance;
                let stocks;

                if (!USER_USD_BALANCES[userId]) {
                    balance = 0
                } else {
                    balance = USER_USD_BALANCES[userId]
                    stocks = STOCK_BALANCES[userId]
                }
                console.log(balance)
                const response ={
                    usd: balance, 
                    stock:  JSON.stringify(stocks)
                
                }
                await sendClinet.HSET(callbackId ,response)
            }

            if (data == "create_order") {
                console.log("inside create order",JSON.parse(value.element).payload)
                const parsedData = CreateOrderSchema.safeParse(JSON.parse(value.element).payload)
                if(!parsedData.success){
                    throw Error("Validation failed")
                }

                const userId = parsedData.data.userId;
                const type = parsedData.data.type;
                const price = parsedData.data.price;
                const qty = parsedData.data.qty;
                const ticker = parsedData.data.ticker
                const callbackId = parsedData.data.callbackId

                if (type === 'ask') {
                    const availableQty = STOCK_BALANCES[userId]?.[ticker] ?? 0;
                    if (availableQty < qty) {
                        const response = {
                            type: 'Error',
                            message: "you have less Quantity"
                        }
                        await sendClinet.HSET(callbackId, response);
                        return
                    }
                }

                if (type === 'bid') {
                    const requiredAmount = price * qty
                    if (USER_USD_BALANCES[userId]! < requiredAmount) {
                        const response = {
                            type: 'Error',
                            message: "you have less USD"
                        }
                        await sendClinet.HSET(callbackId, response);
                        return
                    }
                }
                const orderId = Math.floor(Math.random() * 1000)
                
                const res = SOL_ORDERBOOK.addOrder(userId, type, price, qty, orderId);

                res.fills.forEach(fill => {

                    if (fill.type === 'orderbookupdate') {
                        
                        if (type == 'bid') {
                            const amoutToLock = fill.price * fill.qty
                            USER_USD_BALANCES[fill.userId]! -= amoutToLock
                        }

                        if (type == 'ask') {
                            STOCK_BALANCES[fill.userId]![ticker]! -= fill.qty
                        }

                    }

                    if (fill.type == 'fill') {

                        if (type == "bid") {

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
                    await sendClinet.HSET(callbackId, { result: result })
                } catch (error: any) {
                    console.log("error", error)

                }
            }

            if (data == "cancel_order") {
                console.log("inside calcle order",JSON.parse(value.element).payload)
                const parsedData = CancelOrderSchema.safeParse(JSON.parse(value.element).payload)

                if(!parsedData.success){
                    console.log(parsedData.error.message)
                    throw Error("Validatation failed")
                }

                const type = parsedData.data.type;
                const price = parsedData.data.price;
                const orderId = parsedData.data.orderId;
                const callbackId = parsedData.data.callbackId
                const userId = parsedData.data.userId
                const ticker = parsedData.data.ticker

                const response = SOL_ORDERBOOK.cancelOrder(userId, type, price, orderId)

                if(!response){
                    return;
                }

                const result = JSON.stringify(response)

                if(response?.type === "success"){

                    if(type == 'ask'){
                        STOCK_BALANCES[userId]![response.symbol]! += response.order.qty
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