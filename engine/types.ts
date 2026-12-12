import z from "zod"

export const OnrampIncomingMessageSchema = z.object({
    type: z.string(),
    payload: z.object({
        userId: z.number(),
        amount: z.number()
    })
})

const DepositeIncomingMessageSchema = z.object({
    type: z.string(),
    payload: z.object({
        userId: z.number(),
        ticker: z.string(),
        qty: z.number()
    })
})

export const  OnRampSchema = z.object({
    userId: z.number(),
    amount: z.number(),
    callbackId: z.string()
})

export const TypeSchema = z.string()

export const DepositeSchema = z.object({
    userId: z.number(),
    ticker: z.string(),
    qty: z.number(),
    callbackId: z.string()
})

export const GetBalanceSchema = z.object({
    userId: z.number(),
    callbackId: z.string()
})

export const CreateOrderSchema = z.object({
    userId: z.number(),
    type: z.enum(["bid","ask"]),
    price: z.number(),
    qty: z.number(),
    ticker: z.string(),
    callbackId: z.string()

})

export const CancelOrderSchema = z.object({
    type:z.enum(["bid","ask"]),
    price: z.number(),
    orderId: z.number(),
    callbackId: z.string(),
    userId: z.number(),
    ticker: z.string()
})