import express, { Router } from 'express';
import { CreateUserSchema, DeleteOrderSchema, DepositSchema, GetBalanceSchema, OnrampSchema, PlaceOrderSchema, SigninUserSchema } from './types';
import { DATABASE_URL, JWT_SECRET } from './config';
import jwt from "jsonwebtoken"
import { middleware } from './middleware';
import { createClient } from 'redis'
import { db } from './src/prisma/db';
import { object } from 'zod';

const ENGINE_QUEUE = "engine-queue"
const client = createClient();
client.connect()

const prisma = db.orm.public
const app = express()
app.use(express.json())


function getRamdomId(){
    let result= "";
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYS1234567890abcdefghijklmnopqrestuvwxyz'
    for (let i = 0; i < 10; i++) {
        result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result
}

app.post("/signup", async (req, res) => {
    const parsedData = CreateUserSchema.safeParse(req.body)
    if (!parsedData.success) {
        return res.status(411).json({
            message: "Validation failed"
        })
    }

    const existingUser = await prisma.User.where({ username: parsedData.data.username }).first();

    if (existingUser) {
        return res.status(411).json({
            messsage: "User already exist"
        })
    }

    const newUser = await prisma.User.create({
        username: parsedData.data.username,
        password: parsedData.data.password,
        available: 0,
        locked: 0
    })


    res.status(200).json({
        id: newUser.id,
        message: "Signup successfull"
    })

})

app.post("/signin", async (req, res) => {
    const parsedData = SigninUserSchema.safeParse(req.body)
    if (!parsedData.success) {
        return res.status(411).json({
            message: "Validation failed"
        })
    }

    // const existingUser = await pool.query(`SELECT * FROM users WHERE username=$`, [parsedData.data.username])
    const existingUser = await prisma.User.where({
        username: parsedData.data.username
    }).first();

    if (!existingUser) {
        return res.status(411).json({
            messsage: "User not exist"
        })
    }

    if (existingUser.password !== parsedData.data.password) {
        return res.status(403).json({
            message: "Wrong password"
        })
    }

    const token = jwt.sign({ id: existingUser.id, username: existingUser.username }, JWT_SECRET)

    res.status(200).json({
        token: token,
        message: "SignIn successfull"
    })

})

app.post("/onramp", middleware, async (req, res) => {
    const parsedData = OnrampSchema.safeParse(req.body);
    if (!parsedData.success) {
        return res.status(411).json({
            message: "Validation failed"
        })
    }
    const callbackId = getRamdomId()
    await client.lPush("engine-queue", JSON.stringify({
        type: "onramp",
        payload: {
            userId: (req as any).user.id,
            amount: parsedData.data.usd,
            callbackId: callbackId
        }
    }))

    let result
    while (true) {
        const value = await client.HGETALL(String(callbackId))
        if (Object.keys(value).length == 0) continue;
        await client.DEL(String(callbackId))
        result = value
        break;
    }

    return res.status(200).json({
        message: "Onramp completed",
        result
    })
})

app.post("/deposit", middleware, async (req, res) => {
    console.log("inside deposite",req.body)
    const parsedData = DepositSchema.safeParse(req.body)
    if (!parsedData.success) {
        return res.status(411).json({
            message: "Validation failed"
        })
    }

    const callbackId = Math.floor(Math.random()*1000)

    try {
        await client.lPush("engine-queue", JSON.stringify({
            type: "deposit",
            payload: {
                userId: (req as any).user.id,
                qty: parsedData.data.qty,
                ticker: parsedData.data.ticker,
                callbackId: callbackId
            }
        }))
        let result
        console.log("callbackId",callbackId)
        while (true) {
            const value = await client.HGETALL(String(callbackId))
            if (Object.keys(value).length == 0) continue;
            await client.DEL(String(callbackId))
            result = value
            break;
        }

        return res.status(200).json({
            message: "Deposite success",
            result
        })
    } catch (error) {
        return res.status(403).json({
            message: "Error while deposite"
        })
    }
})

app.post("/getbalance", middleware, async (req, res) => {

    const parsedData = GetBalanceSchema.safeParse(req.body);
    if (!parsedData.success) {
        return res.status(411).json({
            message: "Validation failed"
        })
    }

    const callbackId = Math.floor(Math.random()*1000)

    try {
        await client.lPush("engine-queue", JSON.stringify({
            type: "get_balances",
            payload: {
                userId: (req as any).user.id,
                callbackId: callbackId
            }
        }))
        let result;
        
        while (true) {
            const value = await client.HGETALL(String(callbackId))
            if (Object.keys(value).length == 0) continue;
            await client.DEL(String(callbackId))
            result = value;
            break;
        }
        console.log("result",result)
        return res.status(200).json({
            message: "balance fetch successfully",
            result
        })

    } catch (error) {
        res.status(411).json({
            message: "Something went wrong"
        })
    }

})

app.post('/order',middleware,async(req, res) => {
    console.log("hello there")
    console.log(req.body)
    const parsedData = PlaceOrderSchema.safeParse(req.body);
    if(!parsedData.success){
        return res.status(411).json({
            message:"Validation failed"
        })
    }

    const callbackId = getRamdomId();

    try {
        await client.lPush(ENGINE_QUEUE, JSON.stringify({
            type:"create_order",
            payload: {
                userId: (req as any).user.id,
                type: parsedData.data.type,
                price: parsedData.data.price,
                qty: parsedData.data.qty,
                ticker: "sol",
                callbackId: callbackId
            }
        }))

        let result;
        while(true){
            const value = await client.HGETALL(String(callbackId))
            if (Object.keys(value).length == 0) continue;
            
            result = value;
            await client.DEL(String(callbackId))
            break;
        }
        const response = JSON.parse(result.result!)

        if(result.type === "Error"){
            res.status(200).json({
                type: result.type,
                message: result.message
            })
            return
        }

        res.status(200).json({
            message:"Order craeted Successfully",
            orderId: response.orderId,
            fills: response.fills
        })
    } catch (error) {
        res.status(411).json({
            message: "Something went wrong"
        })
    }
    
})

app.post('/cancel', middleware, async(req,res) => {
    console.log(req.body)
    const parsedData = DeleteOrderSchema.safeParse(req.body)  
    
    if(!parsedData.success){
        console.log("hello there from success")
        return res.status(411).json({
            message:"Validation failed"
        })
    }
    
    const callbackId = getRamdomId()

    try {
        await client.lPush(ENGINE_QUEUE,JSON.stringify({
            type:"cancel_order",
            payload:{
                userId: (req as any).user.id,
                type: parsedData.data.type,
                price: parsedData.data.price,
                orderId: parsedData.data.orderId,
                callbackId: callbackId,
                ticker: parsedData.data.ticker
            }
        }))

        let result;

        while(true){
            const value = await client.HGETALL(String(callbackId))
            if(Object.keys(value).length == 0) continue

            result = value
            
            break;
        }

        const response = JSON.parse(result?.response!)
        console.log(response)
        
        if(response.type !== 'success'){
            return res.status(411).json({
                message: response.message
            })
        }

        res.status(200).json({
            message: response.message
        })

    } catch (error: any) {
        console.log(error.message)
    }

})

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Hello there"
    })
})

app.listen(3000, () => {
    console.log("hello from server")
})